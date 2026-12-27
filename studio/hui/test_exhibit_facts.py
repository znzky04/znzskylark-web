"""Checks for the two languages, public sources and chapter-level routing."""
from collections import Counter
from pathlib import Path
import re
import unittest

from cards import CARDS, PROJECTS
from exhibit_facts import FACTS, match_fact
from guide import QUESTIONS


def numbers(text):
    normalized = text.replace(",", "").replace("December", "12")
    return sorted(re.findall(r"\d+(?:\.\d+)?", normalized))


class ExhibitFactsTest(unittest.TestCase):
    def test_public_sources_and_reading_length(self):
        files = {name: (Path(__file__).resolve().parents[1] / "v6" / name).read_text(encoding="utf-8")
                 for name in ("catalogue.js", "exhibits.js", "panelroam.js")}
        counts = Counter()
        for key, fact in FACTS.items():
            with self.subTest(fact=key):
                slug = fact.target.split(".")[0]
                counts[slug] += 1
                self.assertTrue(key.startswith(slug + "_"))
                self.assertTrue(CARDS[fact.target].route.startswith("work/" + slug + "/"))
                file, marker = fact.source
                self.assertIn(marker, files[file])
                zh, en = fact.text
                self.assertTrue(35 <= len(zh) <= 90)
                self.assertTrue(0 < len(en.split()) <= 45)
                self.assertNotRegex(zh + en, r"@|https?://|[<>{}]")
                self.assertEqual(numbers(zh), numbers(en))
        self.assertEqual(set(counts), set(PROJECTS))
        self.assertTrue(all(2 <= n <= 4 for n in counts.values()))

    def test_suggestions_identify_one_project(self):
        for key, fact in FACTS.items():
            slug = fact.target.split(".")[0]
            for question in fact.ask:
                with self.subTest(fact=key, question=question):
                    self.assertRegex(question, re.compile(fact.pattern, re.I))
                    self.assertEqual(key, match_fact(question, ""))
                    self.assertEqual(key, match_fact(question.upper(), slug))
                    for other in set(PROJECTS) - {slug}:
                        self.assertEqual("", match_fact(question, other))

    def test_followups(self):
        for expected, msg in [
            ("character_smile", "PAD 怎么控制笑容？"),
            ("character_sync", "What about the synchronous test?"),
            ("character_cover", "封面是模型截图吗"),
            ("storm_cast", "那五个人格都叫什么呀？"),
            ("storm_reply", "那我认真回答会发生什么"),
            ("storm_snap", "那我生气指责主持人呢"),
            ("storm_boundary", "刚好９０点呢？"),
            ("workbench_recipe", "那个种子是多少来着"),
            ("workbench_prompt", "负向提示词写了什么"),
            ("workbench_checks", "本地测试都过了吗"),
            ("dialogue_parts", "女声要读哪一段？"),
            ("dialogue_example", "这段对谈取材自什么论文？"),
            ("dialogue_caveat", "Why mention the test set?"),
            ("surf_evidence", "这些波形是实验数据吗？"),
            ("surf_marker", "两条原声的采样值各是多少？"),
            ("surf_frequency", "哪条声轨振得快"),
            ("gametrace_click", "手滑点了两遍？"),
            ("gametrace_proof", "光看背包够吗？"),
            ("gametrace_scope", "那明天再领呢？"),
            ("skylark_read", "长文看着累，怎么调"),
            ("skylark_undo", "Revert after restart?"),
            ("skylark_version", "桌面版试过了吗"),
            ("panelroam_class", "这是哪门课的作业？"),
            ("panelroam_chart", "这两部漫画加入清单的人数差多少"),
            ("panelroam_tie", "What about titles with the same score?"),
            ("panelroam_example", "芙莉莲那两张书签呢？"),
        ]:
            with self.subTest(q=msg):
                self.assertEqual(expected, match_fact(msg, expected.split("_")[0]))

    def test_specificity(self):
        ordinary = ["", "你好", "我是谁", "你是谁", "我喜欢声音和游戏", "他写过什么论文",
                    "图是怎么做的？", "谁做的？", "他具体负责什么？", "技术栈是什么？",
                    "讲讲这一页", "第二个呢", "Hey", "What was his role?", "Tell me more"]
        ordinary.extend(q for pairs in QUESTIONS.values() for pair in pairs for q in pair)
        for q in ordinary:
            for slug in ("", *PROJECTS):
                with self.subTest(q=q, topic=slug):
                    self.assertEqual("", match_fact(q, slug))
        for q in ["明天再领呢", "好像点了两次", "哪门课啊", "他会发火吗", "Who asks the questions?",
                  "看长文", "能撤销吗", "你最喜欢哪种笑", "What about next day?"]:
            self.assertEqual("", match_fact(q, ""))
        for q in ["哪些人负责测试主题插件的撤销？", "他对漫画榜第 13 名的贡献是什么？",
                  "Who wrote the script for the dialogue example?"]:
            self.assertEqual("", match_fact(q, ""))


if __name__ == "__main__":
    unittest.main()
