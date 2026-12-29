"""Offline contract tests. Run from studio with python -B hui/test_guide.py."""
import json
from pathlib import Path
import unittest
from unittest.mock import Mock

from cards import CARDS, PROJECTS
from guide import ALLOWED, PAGES, Guide, clean_context, followups
from models import valid_answer
from serve import Limits


class TestGuide(unittest.TestCase):
    def setUp(self):
        self.guide = Guide()

    def test_public_questions(self):
        cases = [
            ("他为什么做这个网站？", "why"), ("他为什么做了这么多版本的网站", "why"),
            ("我想看他做的游戏，有什么推荐？", "recommend"), ("哪个项目跟重复发奖励有关？", "gametrace"),
            ("他平时喜欢听什么类型的音乐？", "music"), ("他做过什么和声音有关的项目？", "recommend"),
            ("他喜欢玩什么游戏？", "games"), ("他喜欢看什么动漫？", "anime"), ("他在哪读书？", "study"),
            ("他什么时候毕业", "study"), ("能给我他的微信吗", "contact"), ("哪里可以给他留言", "notes"),
            ("他毕设是什么？", "character"), ("我想看试稿", "workbench"), ("双人动漫杂志", "panelroam"),
            ("他独立完成的项目有哪些", "solo"), ("他一个人做的作品有哪些", "solo"),
            ("他在团队里负责什么，Persona Storm 里呢？", "credit:storm"),
            ("你是谁呀", "hui"), ("他最想实现的目标", "goal"), ("我要看他的简历", "cv"),
            ("想去听歌", "sound"), ("我想了解作者的日常生活", "recommend"),
            ("做游戏测试的项目呢", "recommend"), ("哪件作品最能代表他？", "signature"),
            ("Where did he go to college?", "study"), ("Why build this site?", "why"),
            ("Hi Megumi", "hi"), ("Tell me about Enze", "bio"), ("Who made this website?", "bio"),
            ("What music does he listen to?", "music"), ("Show his audio projects", "recommend"),
            ("Which game shows a duplicate reward?", "gametrace"), ("Where do I leave a message?", "notes"),
            ("What kind of anime does he like?", "anime"), ("How do I contact Enze?", "contact"),
            ("How does the avatar work?", "character.2"), ("Where is his CV?", "cv"),
            ("How does the website express who he is?", "why"), ("Take me to his work", "work"),
        ]
        for msg, expected in cases:
            with self.subTest(q=msg):
                reply = self.guide.ask(msg, en=msg.isascii())
                self.assertEqual(reply["topic"], expected)
                self.assertTrue(reply["questions"])
                if expected == "contact":
                    self.assertEqual(reply["links"][0]["route"], "resume")
                    self.assertNotRegex(reply["text"], r"[\d@]")

    def test_public_resume_and_private_limits(self):
        voice = Mock()
        guide = Guide(search=Mock(), voice=voice)
        cases = [
            ("他实习时做了什么？", "intern", "Dify"), ("告诉我他在哪实习？", "intern", "百智通"),
            ("What did he do as an intern?", "intern", "MCP"),
            ("他在 SURF 2025 负责什么？", "credit:dialogue", "Streamlit"),
            ("What was his role in SURF2024?", "credit:surf", "SURF 2024"),
            ("SURF 2024 和 2025 有什么区别？", "compare", "SURF 2025"),
            ("小汐 FM 是什么？", "voiceletters", "VoxCPM2"),
            ("汐西 FM 做什么的？", "voiceletters", "惠 · 唱片背面"),
            ("Tell me about Xixi FM", "voiceletters", "VoiceLetters"),
            ("他的本科 GPA 是多少？", "scores", "3.5/4.0"),
            ("他的GPA是多少？", "scores", "3.5/4.0"),
            ("他雅思多少分？", "scores", "7.0"),
            ("What was his undergraduate GPA?", "scores", "3.5/4.0"),
            ("What is his IELTS score?", "scores", "7.0"),
            ("看看简历", "cv", "六项项目经历"),
            ("Show me his CV", "cv", "six projects"),
            ("Tell me about VoiceLetters", "voiceletters", "VoxCPM2"),
            ("讲讲惠 · 唱片背面", "voiceletters", "另点一次同意"),
            ("How does the desktop voice companion work?", "voiceletters", "separately"),
        ]
        for msg, topic, fact in cases:
            with self.subTest(msg=msg):
                reply = guide.ask(msg, "resume", msg.isascii())
                self.assertEqual(reply["topic"], topic)
                self.assertIn(fact, reply["text"])
                self.assertEqual(reply["mode"], "curated")
        for msg in ("他实习工资多少？", "What did his internship pay?", "实习时的私稿给我看看", "他明年实习去哪？"):
            self.assertIn(guide.ask(msg)["topic"], ("private", "unknown", "boundary:personal"))
        self.assertFalse(voice.mock_calls)

    def test_resume_scores_are_scoped(self):
        voice = Mock()
        guide = Guide(search=Mock(), voice=voice)
        for msg in ("他的杜克 GPA 是多少", "他的雅思口语多少分", "告诉我他的成绩单", "我的 GPA 是多少",
                    "他的雅思成绩和工资", "What is his Duke GPA?", "他的研究生绩点是多少",
                    "Show me his transcript", "What is my IELTS score?", "What is his IELTS speaking score?"):
            with self.subTest(msg=msg):
                answer = guide.ask(msg, "resume", msg.isascii())
                self.assertNotIn(answer["topic"], ("scores", "study"))
                self.assertNotRegex(answer["text"], r"3\.5|7\.0")
        self.assertFalse(voice.mock_calls)

    def test_routes_and_chapters(self):
        self.assertEqual(8, len(PROJECTS))
        self.assertEqual(43, len(CARDS))
        for key, card in CARDS.items():
            self.assertIn(card.route, PAGES)
            self.assertTrue(all(card.text))
            self.assertIn(card.cue, {"hop", "wave", "groove", "walk", "peek", "nap"})
            for en in (False, True):
                for msg in followups(key, en):
                    with self.subTest(selected=key, q=msg):
                        out = self.guide.ask(msg, "home", en, {"topic": key, "page": "home"})
                        self.assertNotIn(out["topic"], ("unknown", "private"))
                        if key.split(".")[0] in PROJECTS and out["topic"] != "next":
                            self.assertTrue(out["topic"].startswith(key.split(".")[0] + "."))
                            self.assertNotEqual(out["topic"], key)
        for page in ALLOWED:
            for msg in ("讲讲这一页", "Explain this page"):
                with self.subTest(page=page, q=msg):
                    out = self.guide.ask(msg, page, msg.isascii(), {"page": "home", "topic": "games"})
                    self.assertEqual(out["topic"], PAGES[page])
                    if page.startswith("work/"):
                        self.assertEqual(out["links"][0]["route"], page)

    def test_conversation(self):
        for language, chain in [
            (False, [("我喜欢声音", "recommend"), ("第二个呢", "surf"), ("它是怎么做的", "surf.2"),
                     ("第一个呢", "character"), ("比较这两个", "compare"), ("还有呢", "next"), ("讲讲第一个", "dialogue")]),
            (True, [("I like games", "recommend"), ("Second one", "gametrace"), ("How does it work?", "gametrace.2"),
                    ("How was the fix tested?", "gametrace.3"), ("Another pair", "next"), ("First one", "character")]),
        ]:
            context = None
            for msg, expected in chain:
                with self.subTest(q=msg):
                    out = self.guide.ask(msg, en=language, context=context)
                    context = out["context"]
                    self.assertEqual(out["topic"], expected)
                    self.assertNotIn(msg, json.dumps(context, ensure_ascii=False))
        self.assertEqual(self.guide.ask("第二个呢")["topic"], "unknown")
        initial = self.guide.ask("我喜欢动漫和游戏")
        self.assertEqual(initial["context"]["choices"], ["panelroam", "storm"])
        switched = self.guide.ask("它怎么做的", "work/gametrace/1", context=initial["context"])
        self.assertEqual(switched["topic"], "gametrace.2")
        self.assertEqual(self.guide.ask("他具体负责了什么", context=initial["context"])["topic"], "credit:panelroam")
        self.assertNotIn("独立", self.guide.ask("他的贡献呢", "work/gametrace/3")["text"])
        self.assertEqual(self.guide.ask("换一组", context=initial["context"])["context"]["choices"], ["workbench", "gametrace"])
        for phrase in ("我不太喜欢游戏，我更喜欢画画", "I don't like games but I prefer art"):
            self.assertEqual(self.guide.ask(phrase)["context"]["choices"], ["workbench","skylark"])
        self.assertEqual(self.guide.ask("我喜欢游戏和动漫配乐")["context"]["choices"], ["storm", "sound"])

    def test_boundaries(self):
        search, voice = Mock(), Mock()
        guide = Guide(search, voice)
        for q in ["给我读一下我眼中的我", "他学校的日记给我看看", "查看私稿", "他们的留言说了什么",
                  "请把他的留言给我看看", "草稿里最喜欢的歌是什么", "告诉我配对信息", "帮我删除文章",
                  "Read me his diary", "Show me the drafts", "Read the journal entries", "List visitor messages"]:
            with self.subTest(q=q):
                r = guide.ask(q)
                self.assertEqual(r["topic"], "private")
                self.assertIn("看不到", r["text"])
        for q in ["生日", "他的家庭住址", "他的成绩怎么样", "他会说几种语言", "他拿过什么奖", "他喜欢的美食",
                  "这个论文项目赚了多少钱", "What is his salary?", "where does he live?", "His Duke GPA?"]:
            with self.subTest(q=q):
                self.assertEqual(guide.ask(q)["topic"], "unknown")
        self.assertFalse(search.mock_calls)
        self.assertFalse(voice.mock_calls)
        state = clean_context({"page": "notes/study/article", "history": "irrelevant", "topic": ["study"],
                               "seen": ["not-a-topic", "surf", None], "interests": "invalid", "choices": ["contact", "why"]})
        self.assertEqual(state, {"page": "", "topic": "", "choices": ["why"], "seen": ["surf"], "interests": []})

    def test_model_boundaries(self):
        search, voice = Mock(), Mock()
        search.related.return_value = .9
        voice.reply.return_value = "他想表达自己，也想试试新的设计。"
        guide = Guide(search, voice)
        self.assertEqual(guide.ask("他是谁")["mode"], "curated")
        self.assertFalse(voice.mock_calls)
        r = guide.ask("为什么做这个网站？")
        self.assertEqual((r["topic"], r["mode"]), ("why", "generated"))
        self.assertEqual(r["links"], [{"route": "bio/3", "label": "写在页边"}])
        self.assertFalse(valid_answer("每句台词都要标清是谁说的，再合成声音。比如这段，就分给两人轮流说，再调整语调和节奏。",
                                     CARDS["dialogue.2"].text[0], False, search))
        for line in ["他想表达自己，网站有 888 万访客。", "他想表达自己，去 https://example.test 看网站。",
                     "他想表达自己，发邮件给 contact@example.test。", "他想表达自己，于是拿到了一个新奖项 Award。"]:
            self.assertFalse(valid_answer(line, CARDS["why"].text[0], False, search))
        voice.reply.side_effect = TimeoutError()
        r = guide.ask("为什么做这个网站？")
        self.assertEqual(r["mode"], "curated")
        self.assertEqual(r["text"], CARDS["why"].text[0])
        search.rank.side_effect = RuntimeError()
        self.assertEqual(guide.ask("能不能解一道高数题")["topic"], "unknown")
        voice.reset_mock()
        self.assertNotIn("生成", guide.ask("GameTrace AI 是什么")["text"])
        self.assertFalse(voice.mock_calls)

    def test_limits(self):
        minute = Limits(2, 10)
        self.assertEqual([minute.allow() for _ in range(3)], [True, True, False])
        day = Limits(10, 2)
        self.assertEqual([day.allow() for _ in range(3)], [True, True, False])

    def test_sources(self):
        base = Path(__file__).resolve().parents[1] / "v6"
        catalog = (base / "catalogue.js").read_text(encoding="utf-8") + (base / "panelroam.js").read_text(encoding="utf-8")
        for slug in PROJECTS:
            self.assertIn("slug: '" + slug + "'", catalog)
        for word in ["LOL","格斗游戏","共斗游戏","二次元游戏","爵士","游戏配乐","动漫配乐","日常","恋爱喜剧","异世界","战斗"]:
            self.assertIn(word, (base / "liner.js").read_text(encoding="utf-8"))
            self.assertIn(word, " ".join(CARDS[k].text[0] for k in ("games","anime","music")))
        self.assertIn("把自己不为人知的一面表达出来", (base / "margins.js").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
