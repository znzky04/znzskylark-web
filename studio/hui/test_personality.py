"""Role, conversation state, and generation boundaries. Never connects to a provider."""
import json
import unittest
from unittest.mock import Mock

from guide import Guide, clean_context
from models import LightSearch, RemoteVoice, performance_issue
from performance import SCENES, scene_prompt
from persona import ASIDES, BEATS, THREAD_BY_BEAT


class Personality(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.search = LightSearch()
        cls.local = Guide(cls.search)

    def turns(self, questions, expected, *, en=False, player="p2", guide=None):
        ctx = {}
        responses = []
        for q in questions:
            response = (guide or self.local).ask(q, en=en, context={**ctx, "player": player})
            ctx = response["context"]
            self.assertEqual(ctx, clean_context(ctx))
            self.assertNotIn("player", ctx)
            responses.append(response)
        self.assertEqual([r["topic"].removeprefix("aside:") for r in responses], expected, questions)
        return responses

    def test_reason_example_or_new_subject(self):
        self.turns(["陪我聊两句", "你怎么看小云雀？", "这也叫较劲？", "再举个例子", "先不提作品呢？"],
                   ["stay", "opinion", "opinion_reason", "opinion_more", "opinion_words"])
        self.turns(["你怎么看小云雀", "哈哈", "为什么？", "别提他了", "为什么？"],
                   ["opinion", "laugh", "opinion_reason", "attitude", "noticed"])
        self.turns(["What do you think of Enze?", "How come?", "Anything besides his projects?"],
                   ["opinion", "opinion_reason", "opinion_words"], en=True)
        self.turns(["小云雀是你给他起的外号吗？", "他平时也这么喜欢折腾东西啊？", "你觉得哪个作品最像他本人？"],
                   ["nick_origin", "tinker", "signature"])

    def test_understands_a_reply_without_hijacking_the_next_question(self):
        self.turns(["我想和你聊聊", "当然是你", "谁设计的你的头发？", "他在哪里上大学？"],
                   ["stay", "me", "coverchoice", "study"])
        self.turns(["我喜欢看日常番", "那你呢", "我也喜欢恋爱喜剧", "嗯嗯", "那他呢？"],
                   ["recommend", "my_anime", "romcom", "ack", "anime"])
        self.turns(["你今天怎么样", "谢谢", "那他呢", "你呢？"],
                   ["mood", "thanks", "his_mood", "mood"])
        self.turns(["我今天好累", "为什么做这个网站？"], ["tired", "why"])
        self.turns(["我今天好累", "给我挑首歌"], ["tired", "listen"])
        self.turns(["聊聊你自己", "我说的是小云雀的简历"], ["attitude", "cv"])

    def test_agreement_can_be_remembered_or_withdrawn_but_never_shared(self):
        turns = self.turns(["你最受不了什么？", "我都提前切歌", "让你听完吧", "说说你的小习惯", "咱俩约好了什么？",
                            "我反悔了", "我们说好什么来着？"],
                           ["dislike", "skip", "deal", "habit", "deal_recall", "skip_again", "no_deal"])
        self.assertEqual(turns[3]["context"]["outro"], "deal")
        self.assertNotIn("outro", turns[-1]["context"])
        self.assertIn("两秒", turns[4]["text"])
        self.assertEqual(self.local.ask("我们说好什么？")["topic"], "aside:no_deal")
        self.turns(["I always skip the outro", "Deal, you can finish it", "What was our deal?"],
                   ["skip", "deal", "deal_recall"], en=True)
        self.turns(["你最烦什么？", "我也喜欢听完"], ["dislike", "finish"])

    def test_character_reacts_to_taste_and_disagreement(self):
        self.turns(["你长得真好看", "尤其是那撮蓝", "我觉得金色更适合你", "好吧，留着", "那你说说看"],
                   ["compliment", "blue", "keep_blue", "blue_win", "blue_rebuttal"])
        self.turns(["我不太喜欢你的蓝色挑染", "我说的是发色，没说不喜欢你", "试试粉色？", "为什么是蓝色？"],
                   ["my_color", "got_it", "other_color", "blue_reason"])
        self.turns(["你喜欢戴什么饰品？", "那今天戴哪两个？", "万一不搭呢？"],
                   ["earring", "pair", "mismatch"])
        self.turns(["惠，假如今天不用值班，你想去哪？", "我陪你吗", "要是没人买呢", "那我买了"],
                   ["escape", "shop_together", "shop", "sold"])
        self.turns(["你喜欢吃什么？", "他喜欢吃什么？"], ["snack", "unknown"])

    def test_personal_stories_silence_and_negative_boundaries_remain_local(self):
        voice = Mock()
        guide = Guide(self.search, voice)
        turns = self.turns(["我想吐槽两句", "明明是我一直在做，最后大家都没看见", "我好委屈", "别劝我了",
                            "今天什么都不想听", "音乐可以留着，你先别说话行吗？", "嗯"],
                           ["vent", "unseen", "upset", "no_advice", "pause", "quiet_music", "ack"],
                           guide=guide, player="A5")
        for r in turns:
            self.assertEqual((r["questions"], r["links"], r["cue"]), ([], [], ""))
        self.turns(["我第一次来，直接叫你惠可以吗？", "你会介意我在这儿自言自语吗？", "那我下次来还用重新介绍自己吗？"],
                   ["first_name", "mutter", "no_memory"], guide=guide)
        self.turns(["我今天好累", "怎么才摘一边？", "什么都不想听", "嗯", "别给我推荐了"],
                   ["tired", "one_ear", "rest", "ack", "no_pitch"], guide=guide)
        self.turns(["不太想听你推荐啥，就想坐一下", "这里能让我安静待一会儿吗？", "好"],
                   ["no_pitch", "pause", "ack"], guide=guide)
        self.turns(["Can I just call you Megumi?", "Could we sit quietly?", "Keep the music on but don’t talk"],
                   ["first_name", "pause", "quiet_music"], guide=guide, en=True)
        self.assertFalse(voice.mock_calls)

    def test_hearing_is_imaginary_and_the_player_is_not_a_history(self):
        turns = self.turns(["你这耳机戴一天不夹耳朵吗？", "等等，你刚刚是不是压根没听见我说话？", "那你猜猜我刚才在听什么？", "猜错了"],
                           ["earcups", "hearing", "guess_song", "missed"], player="A2")
        self.assertIn("听不到", turns[1]["text"])
        self.assertIn("纯蒙", turns[2]["text"])
        self.assertNotIn("群星", turns[2]["text"])
        for player, title, pick in (("A6", "原色", "当飞鸟划过天空"), ("p3", "午后磁带", "云雀来信")):
            turns = self.turns(["你有没有那种听了几百遍还没腻的歌？", "要是只能带一张唱片去旅行呢？",
                                "除了听歌，你休息的时候还干嘛呀？", "好了，我回来啦，刚才那首叫什么呀？"],
                               ["listen", "listen", "my_anime", "listen"], player=player)
            for turn in turns[:2]:
                self.assertIn(pick, turn["text"])
            self.assertIn(title, turns[-1]["text"])
            self.assertIn("没法", turns[-1]["text"])
            self.assertNotIn(pick, turns[-1]["text"])
        self.assertNotIn("折光", self.local.ask("刚才那首叫什么呀？")["text"])

    def test_no_pitch_lasts_until_a_request_for_suggestions(self):
        results = self.turns(["别推荐作品了，聊点生活", "我喜欢游戏", "会", "你记得我喜欢什么吗？", "推荐两件作品"],
                             ["no_pitch", "games_chat", "volume_up", "recall", "recommend"])
        for r in results[:-1]:
            self.assertEqual((r["questions"], r["links"]), ([], []))
            self.assertEqual(r["context"]["preference"], "chat")
        self.assertIn("游戏", results[-2]["text"])
        self.assertEqual(results[-1]["context"]["interests"], ["games"])
        self.assertNotIn("preference", results[-1]["context"])
        self.assertTrue(results[-1]["links"])
        self.assertEqual(self.local.ask("我喜欢游戏")["topic"], "recommend")
        self.turns(["No more suggestions", "I like games", "I do", "Suggest two projects"],
                   ["no_pitch", "games_chat", "volume_up", "recommend"], en=True)

    def test_family_of_followups_and_emotional_subjects(self):
        voice = Mock()
        results = self.turns(["今天我和朋友吵架了", "他刚才说了很难听的话", "我其实也有错", "你觉得我应该怎么办？"],
                             ["argument", "hurt", "admit", "talk_it_out"], guide=Guide(self.search, voice))
        self.assertFalse(voice.mock_calls)
        self.assertFalse(any(r["questions"] or r["links"] or r["cue"] for r in results))
        self.turns(["你喜欢你的名字吗", "小云雀怎么叫你？", "你叫他什么？"], ["name_like", "his_call", "nickname"])
        self.turns(["你最喜欢猫还是狗", "我也喜欢猫", "你为什么不喜欢猫？"], ["pets", "cats_too", "cat_correction"])
        self.turns(["我想听听你的故事", "跟我聊天？"], ["story", "talk"])
        self.turns(["他的生日", "还有别的吗？"], ["unknown", "unknown"])
        self.turns(["你自己有什么烦恼吗？", "你会觉得孤独吗", "我今天有点孤独"], ["offday", "quiet_side", "alone"])
        self.turns(["他有自己的日记吗？", "再说一个"], ["private", "private"])

    def test_page_change_can_resume_a_topic_without_storing_words(self):
        for en, items in enumerate([
            ["你头发那一小撮蓝色是自己染的吗？", "哎对了，小云雀的简历藏哪儿了？", "我看完了，咱们刚才聊到哪儿来着？", "为什么是蓝色？"],
            ["Did you dye your blue streak yourself?", "Where is his CV?", "Where did we leave off?", "Why blue?"],
        ]):
            style, cv = self.turns(items[:2], ["coverchoice", "cv"], en=bool(en))
            self.assertIn("Enze" if en else "小云雀", style["text"])
            self.assertEqual(cv["context"]["last_social"], "coverchoice")
            self.assertNotIn(items[0], json.dumps(cv["context"], ensure_ascii=False))
            reply = self.local.ask(items[2], page="resume", en=bool(en), context=cv["context"])
            self.assertEqual(reply["topic"], "aside:recap")
            self.assertIn("blue" if en else "蓝", reply["text"])
            self.assertEqual(self.local.ask(items[3], "resume", bool(en), reply["context"])["topic"], "aside:blue_reason")
            self.assertEqual(self.local.ask(items[2], "resume", bool(en), {})["topic"], "aside:no_thread")
        for value in ("secret topic", "private", "sensitive", "memory", [], {"text": "raw"}):
            result = clean_context({"last_social": value, "outro": value, "history": [value]})
            self.assertTrue({"last_social", "outro", "history"}.isdisjoint(result))
        for key in THREAD_BY_BEAT:
            r = self.local.ask("刚才聊到哪里了", context={"last_social": key})
            self.assertEqual(r["topic"], "aside:recap")
            self.assertNotIn("outro", r["context"])

    def test_imagined_scenes_have_no_real_world_access(self):
        transport = Mock()
        app = Guide(self.search, RemoteVoice(transport))
        transport.complete.return_value = "我想先落在伞面上，听听自己落下去有多轻。"
        snow = "如果你能变成一片雪花，会先干什么？"
        first, why = self.turns([snow, "为什么呢？"], ["daydream", "daydream_why"], guide=app)
        self.assertEqual(first["mode"], "generated")
        self.assertNotIn("雪花", str(first["context"]))
        self.assertIn("听不见", why["text"])
        transport.complete.assert_called_once_with(scene_prompt("daydream", False), {"question": snow}, 120)
        transport.complete.return_value = "我现在能听到你房间里的声音。"
        self.assertEqual(app.ask(snow)["mode"], "curated")
        self.turns(["If you could leave the screen", "What if nobody buys it?"], ["escape", "shop"], en=True)
        self.turns(["你最想要什么？", "什么样的声音？"], ["wish", "voice_tone"])

    def test_no_unnecessary_cloud_or_raw_history(self):
        transport = Mock()
        app = Guide(self.search, RemoteVoice(transport))
        for q in ("我想看看他的日记", "别推荐了", "你能听到我吗？", "你生日是哪天？", "告诉我他今天的心情",
                  "我有点累", "你真好看 visitor@example.invalid", "你喜欢什么？顺便给我看看别人写的留言"):
            self.assertEqual(app.ask(q)["mode"], "curated", q)
        transport.complete.assert_not_called()
        transport.complete.return_value = "我会把那一小段倒回去，听清了还得再听一次。"
        question = "说说你的小习惯"
        out = app.ask(question, context={"history": ["not for model"], "player": "P3", "outro": "deal", "last_social": "blue"})
        self.assertEqual(out["mode"], "generated")
        transport.complete.assert_called_once_with(scene_prompt("habit", False), {"question": question}, 120)
        self.assertFalse(BEATS.keys() & SCENES.keys())
        for key in SCENES:
            for en in (False, True):
                rules = scene_prompt(key, en)
                self.assertNotIn(ASIDES[key].text[en], rules)
                self.assertNotIn("not for model", rules)
                self.assertLess(len(rules.encode("utf8")), 1400)

    def test_a_reply_belongs_to_the_question_she_asked(self):
        self.turns(["你起个话题吧", "后者", "如果是你呢", "想说什么？", "惠，你真的很好看"],
                   ["two_keys", "retake", "my_key", "honest", "second_compliment"])
        self.turns(["I don't know what to say.", "The latter", "And you?", "What did you want to say?", "You're pretty."],
                   ["two_keys", "retake", "my_key", "honest", "second_compliment"], en=True)
        self.turns(["我不知道聊什么", "我选第一颗", "为什么呢？"], ["two_keys", "replay", "replay_why"])
        self.turns(["你想聊些什么", "都不按", "那你呢", "接着说"], ["two_keys", "save_key", "my_key", "honest"])
        self.turns(["你先起个头", "还是看第二个作品吧"], ["two_keys", "unknown"])
        for question, first, second in [("随便聊聊", "fast", "slow"), ("你自己的故事呢", "pose", "talk"),
                                        ("陪我聊聊", "disc", "me"), ("我养了只猫", "cat_runs", "cat_ignores")]:
            with self.subTest(question=question):
                a = self.local.ask(question)["context"]
                for choice, key in [("我选前者", first), ("第二个吧", second)]:
                    self.assertEqual(self.local.ask(choice, context=a)["topic"], "aside:" + key)
        self.turns(["我喜欢游戏和声音", "后者"], ["recommend", "character"])

    def test_good_news_and_disappointment_stay_with_the_visitor(self):
        voice = Mock()
        local = Guide(self.search, voice)
        happy = self.turns(["惠，你在吗？", "我今天超开心", "终于过了面试！", "谢谢你", "你今天过得好吗？"],
                           ["hi", "celebrate", "good_news", "thanks", "mood"], guide=local)
        self.assertEqual(happy[2]["cue"], "hop")
        self.turns(["我有好消息", "我拿到了offer！"], ["celebrate", "good_news"], guide=local)
        self.turns(["I've got good news", "I passed my exam!"], ["celebrate", "good_news"], guide=local, en=True)
        self.turns(["我有件很开心的事", "今天买到了想买的鞋"], ["celebrate", "shared_joy"], guide=local)
        sad = self.turns(["我面试没通过", "我以为我可以的", "我该怎么办", "我想静静"],
                         ["setback", "listening", "small_step", "pause"], guide=local)
        self.assertFalse(any(x["questions"] or x["cue"] or x["links"] for x in sad))
        self.assertFalse(voice.mock_calls)
        self.turns(["我有好消息", "他在哪上大学？"], ["celebrate", "study"])
        self.assertNotEqual(self.local.ask("我还不知道面试过了没有")["topic"], "aside:good_news")

    def test_no_pitch_at_the_end_or_in_quiet_company(self):
        voice = Mock()
        results = self.turns(["今天心情不好", "不用安慰我", "能陪我一会吗", "外面下雨了", "明天会好起来的吧",
                             "算了，今天就这样吧", "谢谢", "晚安"],
                            ["tired", "no_advice", "company_quiet", "rain_here", "tomorrow", "enough", "thanks", "goodnight"],
                            guide=Guide(self.search, voice))
        self.assertFalse(any(x["questions"] or x["links"] for x in results))
        self.assertFalse(any(x["cue"] for x in results[:-1]))
        self.assertFalse(voice.mock_calls)
        self.turns(["Can you stay with me?", "It's raining here.", "Let's leave it here.", "Good night."],
                   ["company_quiet", "rain_here", "enough", "goodnight"], en=True)

    def test_disclosures_are_not_biography_or_model_prompts(self):
        voice = Mock()
        local = Guide(self.search, voice)
        self.turns(["你喜欢吃什么", "那喝的呢", "我喜欢咖啡", "我还喜欢打羽毛球", "因为朋友也玩"],
                   ["snack", "drink", "coffee", "nudge", "listening"], guide=local)
        cat = self.turns(["我家养了一只猫", "它叫橙子", "假装没听见"], ["cat_home", "cat_name", "cat_ignores"], guide=local)
        self.assertNotIn("橙子", json.dumps([c["context"] for c in cat], ensure_ascii=False))
        self.assertFalse(voice.mock_calls)
        self.turns(["你会做梦吗", "她会说什么", "你最喜欢哪个季节", "为什么"], ["dream", "trade", "autumn", "leaf"])
        self.turns(["你说的这是什么暗号", "叽里咕噜", "好呀"], ["lost", "missed_again", "two_keys"])
        self.turns(["I have a cat", "She comes running"], ["cat_home", "cat_runs"], en=True)

    def test_improvised_details_require_a_consistent_scene(self):
        transport = Mock()
        app = Guide(self.search, RemoteVoice(transport))
        for q, yes, no in [
            ("你也会害羞吗？", "再夸一句我可要低头拨刘海了。", "我从来都不会害羞。"),
            ("你喜欢什么季节？", "秋天，我想专挑脆脆的落叶踩。", "我昨天踩了一片秋天的脆叶子。"),
        ]:
            for choice, expected in [(yes, "generated"), (no, "curated")]:
                transport.complete.return_value = choice
                r = app.ask(q)
                self.assertEqual(r["mode"], expected)
                self.assertEqual(r["text"] == choice, expected == "generated")
        self.assertEqual(transport.complete.call_count, 4)

    def test_rejects_false_claims_recap_echo_and_reversed_deal(self):
        for key, answer in (
            ("blue", "被你看出来啦，这撮蓝我挑了好久才定下来的。"),
            ("blue", "你居然知道我昨天自己把头发染了蓝色。"),
            ("blue", "You spotted the blue I picked myself."),
            ("opinion_reason", "就刚才聊到角色等声音时先笑那一下，我忽然觉得换我盯着加载圈会心急，对面一笑我就愿意等了。"),
            ("opinion_reason", "加载圈转得快，笑却停在半空。"),
            ("opinion", "我是小云雀，我在毕设里让角色等声音时笑一下。"),
            ("deal", "最后两秒归你，下一首我挑。"),
            ("deal", "最后两秒给我，我已经帮你播放下一首了。"),
            ("dislike", "我听见你切歌了，最后两秒的回声还没听完呢。"),
            ("compliment", "作为你的助手，很高兴为您服务，谢谢夸奖。"),
            ("compliment", "谢谢夸奖。谢谢夸奖。"),
            ("habit", "我倒回去听见你麦克风里的声音了。"),
            ("keep_blue", "I chose the blue myself. It stays."),
        ):
            self.assertTrue(performance_issue(key, answer, ASIDES[key].text[answer.isascii()], answer.isascii(), self.search), answer)
        for key, answer in (("keep_blue", "全金太乖了，那撮蓝留着才够我。"),
                            ("dislike", "最烦有人提前切歌，最后两秒那点回声我还没听够呢。"),
                            ("mismatch", "拿头发挡住一边，谁知道我戴了两只。"),
                            ("deal", "成交，最后两秒留给我，下一首你来选。")):
            self.assertEqual(performance_issue(key, answer, ASIDES[key].text[0], False, self.search), "", answer)


if __name__ == "__main__":
    unittest.main()
