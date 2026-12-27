"""Source, conversation and model checks shared by the two transports."""
import json
from pathlib import Path
import unittest
from unittest.mock import Mock

from cards import CARDS, PROJECTS
from guide import ALLOWED, Guide, clean_context
from listening import LIBRARIES
from models import LightSearch, RemoteVoice, repeats_detail
from persona import ASIDES, NO_PROMPTS
from portrait import FACTS, INDEX, PORTRAIT

ROOT = Path(__file__).resolve().parents[1]


class Dialogue(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.search = LightSearch()
        cls.guide = Guide(cls.search)

    def follow(self, questions, en=False, player="p1"):
        state = {}
        turns = []
        for q in questions:
            result = self.guide.ask(q, en=en, context={**state, "player": player})
            state = result["context"]
            turns.append(result)
        return turns

    def check_links(self, data):
        self.assertTrue(data["text"].strip())
        if (data["topic"] == "goodnight" or data["topic"].removeprefix("aside:") in NO_PROMPTS
                or (data["topic"] == "thanks" and "aside" in data["context"])):
            self.assertEqual(data["questions"], [])
        else:
            self.assertTrue(data["questions"])
        self.assertLessEqual(len(data["links"]), 2)
        for link in data["links"]:
            route = link["route"]
            if route not in ALLOWED:
                self.assertRegex(route, r"^(?:collection(?:/[123])?|studio|versions|legacy|play/(?:p[1-3]|a[1-6]))$")
        self.assertEqual(clean_context(data["context"]), data["context"])

    def test_public_index_and_local_anchors(self):
        self.assertEqual(len(INDEX), len(CARDS) + len(FACTS))
        self.assertTrue(all(len(c.queries) == 2 and all(c.queries) for c in INDEX.values()))
        self.assertEqual(len(FACTS), len(PORTRAIT) + sum(f.target.split(".")[0] in PROJECTS for f in FACTS.values()))
        for key, fact in PORTRAIT.items():
            filename, anchor = fact.source
            if filename == "README":
                # The published overview can be adjacent during development,
                # or be the parent of studio in a published checkout.
                paths = [ROOT.parent / "github/README.md", ROOT.parent / "README.md"]
                target = next((p for p in paths if p.is_file() and "## 历代个人网站" in p.read_text(encoding="utf8")), None)
                if not target:
                    continue
            else:
                target = ROOT / "v6" / filename
            with self.subTest(key=key):
                self.assertIn(anchor, target.read_text(encoding="utf8"))

    def test_every_detail_and_its_suggested_questions(self):
        for key, fact in FACTS.items():
            for en, q in enumerate(fact.ask):
                with self.subTest(key=key, question=q):
                    result = self.guide.ask(q, en=bool(en))
                    self.assertEqual(result["context"].get("detail"), key)
                    self.assertEqual(result["topic"], fact.target)
                    self.assertEqual(result["text"], fact.text[en])
                    self.check_links(result)
                    for next_q in result["questions"]:
                        more = self.guide.ask(next_q, en=bool(en), context=result["context"])
                        self.assertNotIn(more["topic"], ("unknown", "private"), next_q)
                        self.assertNotEqual(more["text"], result["text"], next_q)
                        self.check_links(more)

    def test_every_suggested_aside(self):
        for name, aside in ASIDES.items():
            for prompt in aside.prompts:
                for en, q in enumerate(prompt):
                    with self.subTest(name=name, question=q):
                        topic = "storm.2" if name in ("bored", "fire", "quiet", "options", "my_game", "first_stop") else "hui"
                        ctx = dict(page="home", topic=topic, aside=name)
                        result = self.guide.ask(q, en=bool(en), context=ctx)
                        self.assertNotIn(result["topic"], ("unknown", "private", "aside:lost", "aside:unknown_me"))
                        self.assertNotEqual(result["text"], aside.text[en])
                        self.check_links(result)

    def test_hui_and_author_keep_their_own_views(self):
        scenarios = [
            (["你的梦想是什么", "那他呢？", "那你自己呢"], ["aside:wish", "goal", "aside:wish"]),
            (["你怎么看小云雀", "你为什么这么觉得", "再举个例子"], ["aside:opinion","aside:opinion_reason","aside:opinion_more"]),
            (["你怎么看小云雀", "再说一个", "还有别的吗？"], ["aside:opinion","aside:opinion_more","aside:impression"]),
            (["Which project best represents Enze?"], ["signature"]),
            (["你怎么看小云雀", "为什么做这个网站？"], ["aside:opinion", "why"]),
            (["你爱看什么番", "他呢"], ["aside:my_anime", "anime"]),
            (["他玩什么游戏", "你呢", "如果我保持沉默呢"], ["games", "aside:my_game", "aside:quiet"]),
            (["你的爱好", "那他呢"], ["aside:taste","favorites"]),
            (["我觉得你很漂亮", "你很漂亮", "我不喜欢你"], ["aside:compliment", "aside:encore", "aside:space"]),
            (["我好累", "不想听歌，只想聊聊", "当然是你"], ["aside:tired", "aside:stay", "aside:me"]),
            (["我不懂代码", "回击", "那如果沉默呢？", "其他选项呢"], ["aside:first_stop", "aside:fire", "aside:quiet", "aside:options"]),
            (["我不想聊项目", "他平常喜欢听哪些歌"], ["favorites", "music"]),
            (["你为什么叫惠", "那他呢"], ["aside:my_name", "aside:his_name"]),
            (["What do you like?", "What about him?"], ["aside:taste","favorites"]),
            (["What’s your dream?", "And him?"], ["aside:wish","goal"]),
            (["I'm bored", "Fire back", "What if I stay quiet?"], ["aside:bored", "aside:fire","aside:quiet"]),
        ]
        for questions, topics in scenarios:
            with self.subTest(turns=questions):
                results = self.follow(questions, en=questions[0][0].isascii())
                self.assertEqual([r["topic"] for r in results], topics)
                for result in results:
                    self.check_links(result)

    def test_everyday_questions_follow_the_speaker_and_player(self):
        scenes = [
            (["惠，你今天心情怎么样？", "那他呢？", "那你呢？"], ["mood", "his_mood", "mood"]),
            (["他今天开心吗", "那你自己呢"], ["his_mood", "mood"]),
            (["How are you feeling today?", "What about Enze?", "And you?"], ["mood", "his_mood", "mood"]),
            (["你今天怎么样？", "你累不累", "你觉得他累不累"], ["mood", "repeat_mood", "his_mood"]),
            (["你有什么缺点", "那他呢", "那你呢"], ["fault", "his_fault", "fault"]),
            (["你觉得他有什么缺点？", "那你呢？"], ["his_fault", "fault"]),
            (["你觉得他怎么样？", "他今天怎么样？"], ["opinion", "his_mood"]),
            (["你对他印象最深的事是什么", "你觉得他最特别的地方是什么", "再举个例子"], ["opinion", "opinion_more", "impression"]),
            (["你是怎么诞生的？", "你觉得他为什么要做你？"], ["relationship", "purpose"]),
            (["你喜欢吃什么呀", "如果我把网页关了，你会怎样？"], ["snack", "goodbye"]),
            (["What is your favorite food?", "What happens to you if I close this tab?"], ["snack", "goodbye"]),
        ]
        for questions, topics in scenes:
            with self.subTest(q=questions):
                results = self.follow(questions, en=questions[0][0].isascii())
                self.assertEqual([r["topic"] for r in results], ["aside:" + t for t in topics])
                for result in results:
                    self.check_links(result)
        for code, title in (("P2", "云雀来信"), ("A6", "原色")):
            result = self.follow(["给我挑首歌", "你现在开心吗？", "现在放的哪首？"], player=code)[1:]
            self.assertEqual(result[0]["topic"], "aside:mood_playing")
            self.assertTrue(all(title in r["text"] for r in result))
            self.assertNotIn(title, self.follow(["你现在开心吗？"], player=code.lower())[0]["text"])
        for q in ("我今天不开心", "我心情不好，惠"):
            self.assertEqual(self.guide.ask(q)["topic"], "aside:tired")
        self.assertEqual(self.guide.ask("你觉得他今天心情好吗？")["topic"], "aside:his_mood")
        self.assertEqual(self.guide.ask("他最喜欢吃什么？")["topic"], "unknown")
        self.assertEqual(self.guide.ask("他今天日记里说了心情吗？")["topic"], "private")
        self.assertNotIn(self.guide.ask("你觉得他这个项目有什么缺点？")["topic"], ("aside:fault", "aside:his_fault"))
        self.assertEqual(self.guide.ask("他用什么画的你？")["context"]["detail"], "drawing")

    def test_history_counts_only_published_milestones(self):
        for en, questions in enumerate([
            ["个人网站做了几版啊", "第二版呢？", "上一版呢？", "第一版呢？"],
            ["How many versions of the site are there?", "The second one?", "The previous one?", "The first one?"],
        ]):
            results = self.follow(questions, en=bool(en))
            self.assertEqual([r["context"].get("detail") for r in results],
                             ["timeline", "early_site", "old_home", "first_site"])
            self.assertIn("React", results[1]["text"])
            self.assertTrue(all("versions" in [link["route"] for link in r["links"]] for r in results))

    def test_bare_references_without_a_list_never_use_retrieval(self):
        for en, questions in enumerate([
            ["我喜欢游戏和声音", "第二个呢", "那另一个呢", "后者呢"],
            ["I like games and sound", "Second one", "The other one?", "The latter"],
        ]):
            answers = self.follow(questions, en=bool(en))
            self.assertEqual([r["topic"] for r in answers], ["recommend", "character", "storm", "character"])
            for q in questions[1:]:
                for page in ("home", "work/character/2"):
                    with self.subTest(q=q, page=page):
                        voice = Mock()
                        result = Guide(self.search, voice).ask(q, page, bool(en), {})
                        self.assertEqual(result["topic"], "unknown")
                        self.assertEqual(result["context"]["topic"], "")
                        self.assertFalse(voice.mock_calls)

    def test_preferences_and_references(self):
        for q in ("我喜欢声音不喜欢游戏", "不喜欢游戏喜欢声音", "我对游戏没什么兴趣，想看声音",
                  "I like sound not games", "I don't like games but I love audio"):
            with self.subTest(q=q):
                first, memory, more = self.follow([q, "你记得我喜欢什么吗", "换一组"])
                self.assertEqual(first["context"]["choices"], ["character", "surf"])
                self.assertEqual(first["context"]["avoid"], ["games"])
                self.assertIn("声音", memory["text"])
                self.assertNotIn("游戏", memory["text"])
                self.assertFalse(set(more["context"]["choices"]) & {"storm","gametrace"})
        pair, overlap, role = self.follow(["我喜欢游戏和声音", "有没有两者都涉及到的项目？", "他做的部分呢？"])
        self.assertEqual(pair["context"]["choices"], ["storm", "character"])
        self.assertEqual(overlap["topic"], "overlap")
        self.assertIn("事件逻辑和界面", overlap["text"])
        self.assertNotIn("制作音乐", overlap["text"])
        self.assertEqual(role["topic"], "credit:storm")
        self.assertEqual(self.guide.ask("我喜欢游戏和声音，有两者都涉及到的项目吗？")["topic"], "overlap")
        pair, compare, pick, credit = self.follow(["我想看声音项目","区别呢？","你会选谁","后者是他一个人做的吗"])
        self.assertEqual(compare["topic"], "compare")
        self.assertEqual(pick["topic"], "favorite")
        self.assertEqual(credit["topic"], "credit:surf")

    def test_version_and_project_navigation(self):
        answers = self.follow(["历代个人网站", "最早的那个呢", "上一版呢"])
        self.assertEqual([r["context"]["detail"] for r in answers], ["editions","first_site","old_home"])
        self.assertEqual([l["route"] for l in answers[0]["links"]], ["versions", "legacy"])
        self.assertIn("MyWeb", answers[1]["text"])
        self.assertIn("合奏", answers[2]["text"])
        first, comparison, second, credits = self.follow(["他做过哪些暑期研究？", "两个有什么区别", "后者呢", "他的贡献？"])
        self.assertEqual(first["context"]["choices"], ["surf", "dialogue"])
        self.assertEqual(comparison["topic"], "compare")
        self.assertEqual(second["topic"], "dialogue")
        self.assertEqual(credits["topic"], "credit:dialogue")
        self.assertEqual(self.guide.ask("你怎么动起来的？")["links"][0]["route"], "studio")

    def test_music_library_and_live_state(self):
        for edition, tracks in LIBRARIES.items():
            source = (ROOT / ("v6/audio.js" if edition=="a" else "tools/score14.cjs")).read_text(encoding="utf8")
            for n, track in enumerate(tracks, 1):
                for en in (False, True):
                    with self.subTest(edition=edition, index=n, english=en):
                        self.assertIn(track.title[en], source)
                        self.assertIn(track.note[en], source)
                        code = edition + str(n)
                        q = "What's playing?" if en else "现在放的什么歌？"
                        now = self.follow([q], en, code.upper())[0]
                        self.assertIn(track.title[en], now["text"])
                        self.assertEqual([l["route"] for l in now["links"]], ["sound"])
                        paused, note, another = self.follow([q, now["questions"][0], now["questions"][1]], en, code)
                        self.assertIn("quiet right now" if en else "没在播放", paused["text"])
                        self.assertEqual(paused["links"][0]["route"], "play/" + code)
                        self.assertIn(track.note[en], note["text"])
                        self.assertEqual(another["context"]["track"], edition + str(n % len(tracks) + 1))
                        self.assertNotIn("player", paused["context"])
                        if edition == "p":
                            self.assertNotIn("小云雀给它写的", note["text"])
        self.assertIn("找不到", self.follow(["第六首"], player="p1")[0]["text"])
        self.assertIn("漫天星空尽显眼前", self.follow(["第二首"], player="a1")[0]["text"])
        self.assertIn("午后磁带", self.follow(["我今天有点累，挑首歌吧"])[0]["text"])
        self.assertIn("若能触及群星", self.follow(["我今天有点累，挑首歌吧"], player="a1")[0]["text"])

    def test_safe_declines_and_constrained_generation(self):
        voice = Mock()
        guide = Guide(self.search, voice)
        for msg in ("我眼中的我","他写的私稿", "他的生日", "上一条留言内容", "关于小云雀的形象", "他在干嘛呢",
                    "他说的那种能听懂他的角色是什么", "讲讲他虚拟人的技术栈", "表情怎么做的？", "他联系方式",
                    "你是谁？", "他最近在追什么番？", "他喜欢的歌手", "visitor@example.invalid",
                    "为什么做这个网站？附：" + "sk-" + "x"*24, "为什么做这个网站？这是sk-" + "x"*24,
                    "你和他有什么共同点", "为什么是黑胶？", "他想做什么样的角色？"):
            answer = guide.ask(msg)
            self.assertEqual(answer["mode"], "curated", msg)
        voice.complete.assert_not_called()
        voice.reply.assert_not_called()
        voice.perform.assert_not_called()
        voice.pick.assert_not_called()
        for invalid in (None, "", "我是小云雀。我的毕设让角色一直笑。", "我觉得他会笑，每次一起吃饭都点 6 个菜。", "我觉得他喜欢这个表情。https://example.invalid"):
            voice.perform.return_value = invalid
            out = guide.ask("你怎么看小云雀")
            self.assertEqual(out["text"], ASIDES["opinion"].text[0])
        voice.perform.return_value = "我觉得他挺会把一个小念头折腾到底的。想跟喜欢的角色说句话，连等声音合成的几秒，都惦记着能不能让她先笑一下。"
        out = guide.ask("你怎么看小云雀")
        self.assertEqual(out["links"], self.guide.ask("你怎么看小云雀")["links"])
        voice.reply.return_value = "他想把自己不为人知的一面表达出来，也喜欢美术设计。"
        self.assertEqual(guide.ask("为什么做这个网站")["mode"], "generated")
        self.assertNotIn("history", json.dumps(out["context"]))

    def test_remote_edit_preserves_the_subject_and_does_not_echo(self):
        echo = "我看完他的毕设，记得他想让角色在等声音合成时先笑一下。连等声音合成的那几秒，他都惦记着能不能让角色先笑一下。"
        self.assertTrue(repeats_detail(echo, False))
        self.assertTrue(repeats_detail("I like the contrast. I like the contrast!", True))
        self.assertFalse(repeats_detail("我喜欢他收藏页里的小反差。格斗游戏翻过去就是恋爱喜剧。", False))
        transport = Mock()
        guide = Guide(self.search, RemoteVoice(transport))
        transport.complete.return_value = echo
        view = guide.ask("你怎么看小云雀？")
        self.assertEqual(view["mode"], "curated")
        self.assertEqual(view["text"], ASIDES["opinion"].text[0])
        self.assertIn("先笑一下", transport.complete.call_args.args[0])
        transport.complete.return_value = "我喜欢他收藏页里那个小反差。前一页是格斗游戏，翻一页就到了恋爱喜剧。"
        follow = guide.ask("还有呢？", context=view["context"])
        self.assertEqual((follow["topic"], follow["mode"]), ("aside:opinion_more", "generated"))
        rules, data, _ = transport.complete.call_args.args
        self.assertIn("恋爱喜剧", rules)
        self.assertNotIn("还有呢", rules)
        self.assertEqual(data, {"question": "还有呢？"})
        self.assertNotIn(ASIDES["opinion_more"].text[0], rules)
        self.assertNotIn("先笑一下", str(data))
        transport.complete.return_value = "他喜欢美术设计，把这里当作练手的地方。"
        self.assertEqual(guide.ask("为什么做这个网站？")["mode"], "curated")
        self.assertIn("表达出来", transport.complete.call_args.args[0])
        self.assertEqual(transport.complete.call_count, 3)
        transport.complete.return_value = "我建了这个网站，他想把自己不为人知的一面表达出来。"
        self.assertEqual(guide.ask("为什么做这个网站？")["mode"], "curated")
        transport.complete.return_value = "I built this website. He wanted to share a side of himself that people rarely see."
        self.assertEqual(guide.ask("Why did he build this website?", en=True)["mode"], "curated")
        transport.complete.return_value = "他收藏页的小反差，格斗游戏翻一页是恋爱喜剧，像自我介绍。"
        self.assertEqual(guide.ask("还有呢？", context=view["context"])["mode"], "curated")

    def test_character_does_not_repeat_the_visitors_compliment(self):
        voice = Mock()
        voice.perform.return_value = "你真好看。等一下，让我把蓝色发梢也露出来，这样才算夸全了。"
        out = Guide(self.search, voice).ask("你真好看！")
        voice.perform.assert_called_once()
        self.assertEqual(out["mode"], "curated")
        self.assertEqual(out["text"], ASIDES["compliment"].text[0])

    def test_bilingual_site_questions_work_without_any_model(self):
        for q in ("What motivated this personal page?", "What prompted Enze to build a homepage?",
                  "What is the purpose of this website?", "What gave him the idea for this site?",
                  "What inspired you to create this site?", "What was the inspiration behind his website?"):
            with self.subTest(q=q):
                self.assertEqual(self.guide.ask(q, en=True)["topic"], "why")
        for q in ("What are his interests?", "Tell me about Enze’s interests", "What is he into?"):
            self.assertEqual(self.guide.ask(q, en=True)["topic"], "favorites")
        self.assertNotEqual(self.guide.ask("What motivated the AI project?", en=True)["topic"], "why")
        self.assertEqual(self.guide.ask("What part of AI interests Enze?", en=True)["context"]["detail"], "ai_interests")

    def test_unavailable_model_still_uses_supported_local_retrieval(self):
        search, voice = Mock(), Mock()
        search.rank.return_value = [("why", .86), ("study", .38)]
        # A paraphrase outside the explicit site intents exercises the fallback.
        q = "Where did the impulse come from?"
        voice.pick.return_value = ""
        chosen = Guide(search, voice).ask(q, en=True)
        self.assertEqual(chosen, Guide(search).ask(q, en=True))
        self.assertEqual(chosen["topic"], "why")
        voice.pick.assert_called_once()
        voice.reply.assert_not_called()
        # A model that actually saw the question can still decline to choose.
        voice.pick.return_value = "unknown"
        self.assertEqual(Guide(search, voice).ask(q, en=True)["topic"], "unknown")


if __name__ == "__main__":
    unittest.main()
