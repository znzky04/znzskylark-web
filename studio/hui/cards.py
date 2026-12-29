"""Hand-selected public material, kept independent of the journal and author tools.

Each entry gives the same-source link, two short readings and searchable questions.
The IDs double as the only vocabulary allowed in conversation state.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Card:
    route: str
    title: tuple
    text: tuple
    queries: tuple
    cue: str = "peek"


# v6/site.js, margins.js, liner.js, resume.js and public navigation labels.
CARDS = {
    "home": Card("home", ("唱片封面", "Record sleeve"),
        ("我是惠，封面上戴耳机的那个。想认识周恩泽，可以先翻自述第三页，看看他为什么把这个网站做了一版又一版。",
         "I’m Megumi, the one with headphones on the cover. To get to know Enze, I’d start with the third page of his story. It’s where he explains why he kept rebuilding this site."),
        ("首页唱片怎么玩 网站有什么 第一次来先看什么", "How do I explore the record cover and this site?"), "wave"),
    "bio": Card("bio/1", ("日常里的我", "About Enze"),
        ("我叫他小云雀，完整的网名是「小云雀ky」。他叫周恩泽，平时打游戏、看动画、折腾开发工具。说到 AI，他最有兴趣的是声音和画画。",
         "Enze Zhou goes by 小云雀ky online. He plays games, watches anime and tinkers with developer tools. The parts of AI he’s most drawn to are voice and illustration."),
        ("站长作者周恩泽是谁 网名小云雀ky 自我介绍 平时爱好", "Who is Enze Zhou? Tell me about the author and his hobbies."), "wave"),
    "goal": Card("bio/1", ("他想做的角色", "A character who listens"),
        ("他想让喜欢的角色听得懂他的话，接一句只有那个角色才会说的回答，再配上合适的声音。你要是好奇表情怎么跟声音配合，毕业设计里还藏着一条时间轴。",
         "He’d like to talk to a character who listens, answers in a way only that character would, and has a voice to match. The timeline in his thesis shows how expressions and speech fit together."),
        ("他想实现什么 梦想 目标 想做一个能对话的虚拟角色", "What is his ambition for a virtual character that can talk?"), "hop"),
    "study": Card("bio/2", ("求学经历", "Education"),
        ("他本科在西交利物浦大学读信息与计算科学，2026 年 6 月毕业。2026 年 8 月起在杜克大学读电子与计算机工程硕士，方向是机器学习与人工智能，预计 2028 年 5 月毕业。",
         "Enze finished his BSc in Information and Computing Science at Xi’an Jiaotong-Liverpool University in June 2026. He began a Duke MEng in Electrical and Computer Engineering that August, focusing on ML and AI. He expects to graduate in May 2028."),
        ("在哪读书 学校 学历 专业 什么时候毕业 杜克 西浦 本科 硕士", "Where does he study, what is his degree, major and graduation date?"), "walk"),
    "why": Card("bio/3", ("写在页边", "In the margins"),
        ("我最喜欢他写的那句「把自己不为人知的一面表达出来」。他喜欢美术设计，就把这里当作练手的地方，也留给自己一本网页日记。每次换个样子、试试新的 AI 功能，他都乐在其中。",
         "He wanted to share a side of himself that people rarely see. Making a site gave him a way to try his hand at design and keep an online diary. He’s enjoyed trying new looks and AI features with each version."),
        ("为什么做个人网站 建站初衷 缘起 反复迭代这么多版 表达自己", "Why did he build and redesign his personal website so many times?")),
    "hui": Card("bio/1", ("我和小云雀", "Meet Megumi"),
        ("我是惠，周恩泽做的站宠。封面上戴耳机的那个和你旁边这小小一只，都是我。小小的这只话多一点。",
         "I’m Megumi, the mascot Enze Zhou created. The girl in headphones on the cover and the tiny one beside you? Both me. The little one talks more."),
        ("你是谁 惠是谁 站宠 能做什么 试镜间 站宠怎么移动", "Who are you, Megumi? How do I move the mascot and open the studio?"), "wave"),
    "cv": Card("resume", ("一页简历", "Résumé"),
        ("从课堂视频的时间戳，到虚拟人开口前的表情，他做过的事都跟时间挺有缘。简历里有求学、实习和六项项目经历，带箭头的标题可以点开。页顶能打印或存成 PDF。",
         "His résumé covers his education, internship and six projects. Follow the arrows to read more, or use the button at the top to print or save a PDF."),
        ("简历在哪 下载打印 PDF 求职经历", "Where is his CV or résumé? How can I download a PDF?"), "walk"),
    "scores": Card("resume", ("本科成绩与雅思", "Undergraduate GPA and IELTS"),
        ("简历里写的是西交利物浦大学本科 GPA 3.5/4.0，雅思 7.0。杜克大学的成绩没有列在这里。",
         "Enze lists a GPA of 3.5/4.0 for his undergraduate degree at Xi’an Jiaotong-Liverpool University and an IELTS score of 7.0. His Duke grades aren’t listed."),
        ("本人简历 西浦本科绩点 雅思", "Enze’s published undergraduate GPA and IELTS score.")),
    "intern": Card("resume", ("百智通实习", "Baizhitong internship"),
        ("他在 2025 年 6 月到 8 月去苏州百智通实习。点一下笔记就能跳回老师讲那段的视频。他用 Dify 做打点和笔记，跟前端一起对齐时间戳，也参与了 MCP 工具接入。",
         "Enze interned at Suzhou Baizhitong from June to August 2025. He built Dify workflows for chapter notes, aligned timestamps with front-end engineers and helped connect the workflows to MCP. Click a note and the lesson jumps back to that moment."),
        ("百智通 实习经历 教育视频 笔记 Dify MCP", "Where did Enze intern? Baizhitong Dify lecture notes and MCP."), "walk"),
    "voiceletters": Card("resume", ("惠 · 唱片背面", "Hui · VoiceLetters"),
        ("「惠 · 唱片背面」是小云雀做的 Windows 语音伙伴。桌面上的我能用 VoxCPM2 读回信。记忆得逐条确认，想让我改天再问，还要另点一次同意。网页上的我看不到那些记忆。",
         "Hui · VoiceLetters is Enze’s Windows voice companion. She reads replies with VoxCPM2. You approve memories one by one and opt in separately to follow-ups. Here on the website, I can’t see any desktop memories."),
        ("惠 唱片背面 桌面语音伙伴 回信 回访 记忆授权", "Hui VoiceLetters desktop voice companion, letters and opt-in follow-ups."), "groove"),
    "skills": Card("resume", ("技术与工具", "Skills & tools"),
        ("如果从声音入手，他用过 PyTorch 和 Asteroid 做分离实验，也在 Unity 里把语音合成和 OVRLipSync 接到角色上。实习时，他用 Dify 做过带时间戳的课堂笔记。",
         "For audio he’s worked with PyTorch and Asteroid, and connected speech synthesis and OVRLipSync to a Unity character. He also used Dify to turn lecture subtitles into timestamped notes."),
        ("技术栈 编程语言 会哪些技术 工具 技能 开发经验", "What languages, tools, frameworks and technical skills does he use?"), "walk"),
    "contact": Card("resume", ("简历里的联系方式", "Contact on résumé"),
        ("联系方式在简历抬头，电话、邮箱、微信和 GitHub 都在那里。想在站里留句话，也可以去记录空间。",
         "Look at the top of the résumé for his phone, email, WeChat and GitHub. You can also leave a message in the journal."),
        ("怎么联系他 电话 邮箱 微信 GitHub", "How can I contact Enze? Email, phone, WeChat or GitHub?"), "wave"),
    "favorites": Card("collection", ("个人收藏", "Favorites"),
        ("小云雀把收藏分成了游戏、动画和音乐三页。比如他听游戏和动漫配乐，也爱看日常和恋爱喜剧。你想先从哪一页认识他？",
         "His favorites cover games, anime and music. He listens to game and anime scores, and enjoys slice of life and romantic comedy. Which page shall we open first?"),
        ("个人收藏 兴趣爱好 游戏动画音乐 喜欢什么", "What’s in his personal collection of games, anime and music?"), "hop"),
    "games": Card("collection/1", ("收藏 · 游戏", "Favorites · Games"),
        ("他的游戏那一页写着 LOL、格斗游戏、共斗游戏和二次元游戏。想换个角度看他玩游戏的脑回路，可以试试他和队友设计的 Persona Storm。",
         "His games page lists LoL, fighting games, co-op action games and anime-style games. For a glimpse of how he thinks about game design, try his team’s Persona Storm."),
        ("他平时爱玩什么游戏 喜欢LOL 格斗 共斗 二次元", "What games does he like playing? LoL, fighting, co-op, anime games."), "hop"),
    "anime": Card("collection/2", ("收藏 · 动画", "Favorites · Anime"),
        ("日常、恋爱喜剧、异世界、战斗，这四种他都爱看。要是你也有追完一季就想接着补漫画的时候，我想带你翻翻 PANELROAM。",
         "He likes slice of life, romantic comedy, isekai and action. If you finish a season and immediately look for the manga, I’d take you to PANELROAM next."),
        ("平时爱看什么动画 番剧 动漫题材 恋爱喜剧 异世界", "What kinds of anime does he watch? Favorite anime genres."), "hop"),
    "music": Card("collection/3", ("收藏 · 音乐", "Favorites · Music"),
        ("他常听流行、爵士、游戏配乐和动漫配乐。你要是想边看边听，去「听歌」挑一首就行，翻到作品页音乐也会接着放。",
         "He likes pop, jazz, game scores and anime soundtracks. Pick a track on the Music page and it’ll keep playing while you browse his work."),
        ("他平时喜欢听什么歌 音乐类型 曲风 爵士 流行 配乐", "What music does he usually listen to? Pop, jazz, game and anime soundtracks."), "groove"),
    "sound": Card("sound", ("听歌", "Music"),
        ("这一面可以选曲、拖进度条和调音量。挑好一首，再翻去看他做的声音项目吧，音乐会接着放。",
         "You can choose a track, seek or adjust the volume here. Start one and visit his audio projects. The music will keep playing."),
        ("音乐播放器 去哪听歌 暂停 切歌 音量 背景音乐", "Where can I play the music, skip a track or adjust the volume?"), "groove"),
    "notes": Card("notes", ("记录空间", "Journal"),
        ("想给小云雀留句话，进记录空间选「留言」就好。其他栏目留给他自己写。我能指路，文章和留言的内容我看不到。",
         "To leave Enze a note, open Messages in the journal. The other sections are for his writing. I can point the way, but I can’t read entries or messages."),
        ("去哪写留言 记录空间怎么用 访客可以写什么", "Where can a visitor leave a message in the journal?"), "wave"),
    "work": Card("work", ("作品选集", "Selected work"),
        ("这里有八件作品。想看角色怎么先笑再开口，从虚拟人开始。想看一次选择怎么改变结局，我会翻到 Persona Storm。你也可以告诉我自己最感兴趣的方向。",
         "There are eight projects. For a character who smiles before speaking, try the 3D avatar. For a choice that can change tomorrow’s ending, open Persona Storm. Or tell me what you enjoy."),
        ("有哪些项目 作品合集 作品列表 能看哪些成果", "Show me his portfolio. What projects has he worked on?"), "hop"),
}

# v6/catalogue.js + panelroam.js. The same three chapters as each exhibit.
PROJECTS = {}


def project(slug, zh, en, cue, *chapters):
    assert len(chapters) == 3
    PROJECTS[slug] = (zh, en)
    for index, (cn, english, keywords, questions) in enumerate(chapters, 1):
        key = slug if index == 1 else f"{slug}.{index}"
        title = (zh, en) if index == 1 else (f"{zh} · 0{index}", f"{en} · 0{index}")
        CARDS[key] = Card(f"work/{slug}/{index}", title, (cn, english),
                          (keywords, questions), cue)


project("character", "语音驱动 3D 虚拟人", "Voice-driven 3D avatar", "wave",
    ("说完一句话，等角色回答的几秒钟，她能不能先笑一下？小云雀在 Unity 里做了个毕业设计，让虚拟人在语音合成时先有表情，等声音准备好再对口型。",
     "Could a character smile while you wait for her reply? In his Unity thesis prototype, Enze lets the avatar react during speech synthesis and syncs her lips once the audio is ready.",
     "毕业设计 语音互动 三维虚拟人 等待说话", "Voice-driven 3D avatar, senior thesis, character interaction"),
    ("模型给出回答和情绪线索后，Unity 先用愉悦度、唤醒度和支配度控制表情。同时合成声音，等音频准备好，OVRLipSync 再接手嘴部动作。",
     "Unity uses valence, arousal and dominance to set the expression from the model’s reply. Speech is synthesized in parallel. OVRLipSync takes over mouth movements when the audio is ready.",
     "虚拟人如何实现 口型同步 表情 情绪映射 OVRLipSync", "How do the avatar’s expressions and lip sync work?"),
    ("从文字进入主流程算起，设置表情平均在 2.09 秒，发出播放指令平均在 4.44 秒。相差的 2.35 秒是两次程序调用的间隔，实际看到表情和听到声音的时间还没测。",
     "Measured from text input, the expression call averaged 2.09 seconds and the playback request 4.44 seconds. The 2.35-second gap measures code calls. Visible motion and audible sound were not timed.",
     "虚拟人 等多久 延迟 实验结果 2.35 秒 计时", "Avatar delay and measured 2.35-second timing gap"))

project("storm", "Persona Storm", "Persona Storm", "hop",
    ("我会先带你玩一道选择题。Persona Storm 里五种人格轮流过同一个人的生活，今天做的决定会落到明天的人格身上。这是四人团队的 Game Jam 作品，小云雀负责事件逻辑和界面。",
     "I’d start with a choice in Persona Storm. Five personas take turns living one life, and tomorrow’s persona has to live with today’s decisions. Enze handled events and UI in this four-person game jam.",
     "做过什么游戏 人格风暴 团队 游戏设计 Game Jam 五种人格", "Persona Storm team game jam with five personas sharing a life"),
    ("脱口秀上主持人开你玩笑，你会回击还是沉默？回击会让 Barbara 加 8 点，沉默会让 Cathy 加 8 点、Dorothy 减 4 点。这里能把四条分支放在一起看。",
     "On a talk show, do you joke back or stay quiet? A comeback gives Barbara 8 points. Silence gives Cathy 8 and costs Dorothy 4. You can compare all four branches here.",
     "游戏事件 对话分支 脱口秀 主持人 回击 沉默", "Talk show decisions, comeback and silence branches"),
    ("明天接班的人格低于 10 点或高于 90 点，就会触发坏结局。比如 Barbara 已经有 84 点，再回击一次就到 92。如果明天轮到她，你就输了。",
     "The next lead persona loses below 10 or above 90 points. If Barbara starts at 84, a comeback puts her at 92. If she takes over tomorrow, that ends the game.",
     "人格 游戏 为什么会输 坏结局 分数 阈值 Barbara", "When does the game end? Bad ending and persona score thresholds"))

project("workbench", "CelFrame", "CelFrame", "peek",
    ("喜欢上一张的发色，又想留住这一张的光线，怎么记清中间改了什么？小云雀提出对照方案，AI 开发的 CelFrame 把角色试稿和生成参数放在一起，方便回头找那一步。",
     "What if you like the hair in one sketch and the lighting in another? Enze designed the comparison. CelFrame, built with AI, pairs each study with the settings used to make it.",
     "AI绘画 动漫画图 角色试稿 参数记录 CelFrame Comfy Workbench ComfyUI", "CelFrame ComfyUI anime illustration studies and saved settings"),
    ("先固定底模、画幅、采样设置和种子，再把两组提示词分别用在开启和关闭 LoRA 的情况下。四张图横着看提示词，竖着看 LoRA，发型和衣服的区别就容易找了。",
     "Hold the model, canvas, sampling settings and seed fixed. Try two prompts with and without LoRA. Compare the four images across for the prompt and down for LoRA.",
     "试稿怎么对照 四张图 LoRA 提示词 种子", "How do the four prompt and LoRA comparisons work?"),
    ("2.0 版留下了三位原创角色的 21 张本机试稿。2.1 RC1 复核了图片和任务记录，没有重新出图。在线预览用模拟响应，自选 LoRA 组合还要实际出图验证。",
     "Version 2.0 produced 21 local studies of three original characters. The 2.1 RC1 review checked existing images and records. The online preview uses mock responses. Custom LoRA combinations still need a real run.",
     "CelFrame 版本 验证 出图 试稿数量 线上模拟", "Which CelFrame studies were actually generated?"))

project("dialogue", "论文变成一场对谈", "Papers in Two Voices", "groove",
    ("读论文读到一半，你会不会也想打断一下，问句「等等，这是什么意思」？SURF 2025 的团队就把追问交给了第二个说话人。教师能逐句改好台本，再合成双人听力材料。",
     "Ever wanted to stop a paper halfway and ask what a sentence means? The SURF 2025 team gave those questions to a second speaker. Teachers can edit the dialogue before turning it into a listening exercise.",
     "论文 改写成对话 对谈 双人播客 台本 语音合成", "Turning papers into a two-voice conversation or podcast"),
    ("先把文章切段、提取重点，再把不同观点分给两位说话人。每句台词都要标清是谁说的，语音合成时才能接到对应的声音上。",
     "First he splits the article into sections and extracts key points. Two speakers take different perspectives. Each line gets a speaker label so it goes to the right voice during synthesis.",
     "论文对谈 如何改写文章 多声部流程 TTS", "How is an article rewritten into a script and synthesized?"),
    ("我会留心三件事。角色有没有突然改口，原文的限定条件有没有漏掉，两段语音接起来会不会有奇怪的停顿。公式和图表还需要单独处理。",
     "I’d listen for a speaker changing position, a missing qualification, or a strange pause between segments. Formulas and figures still need separate handling.",
     "对谈 语音质检 难点 长对话 停顿", "Reviewing long dialogue, consistency and awkward pauses"))

project("surf", "SURF 2024", "SURF 2024", "groove",
    ("一支麦克风录到两个人同时说话，把音量调低，两个人都会变轻。SURF 2024 研究的是怎么把声音分开。小云雀从训练数据的准备开始，参与了音频源分离实验。",
     "Turn down a recording of two people talking over each other and both get quieter. SURF 2024 explored separating those voices. Enze worked on training data and audio experiments.",
     "音频源分离 两个人同时讲话 混音 暑研 SURF", "Separating two overlapping speakers, summer audio research"),
    ("把两条单独录好的声轨对齐、相加，就有了混合录音。留下原来的两条声轨，训练时就有答案可以对照。他参与的团队用 PyTorch 和 Asteroid 做了分离实验。",
     "Align two separate recordings and add them together. Keep the originals as training references. Enze worked with PyTorch and Asteroid on the data generation process.",
     "音频数据怎么生成 PyTorch Asteroid 混合声轨", "How was source separation training data made?"),
    ("看波形图中间那条竖线。一条声轨的波峰刚好碰上另一条的波谷，混合后的采样值是零，两条原声却都不为零。这张示意图很适合用来理解声音为什么难拆。",
     "Look at the vertical line in the waveform. One peak meets another track’s trough and the mixture reaches zero even though neither source is zero. That’s the tricky part of separating sounds.",
     "波形图 波峰 波谷 抵消 为什么是零", "Why does the mixed waveform cancel to zero?"))


project("gametrace", "GameTrace AI", "GameTrace AI", "peek",
    ("GameTrace AI 里有个本地测试，模拟账号只点了一次领取，网络却把同一个请求发了两遍。同一天的 100 枚金币应该只发一次。点开入账记录，就能看出问题在哪儿。",
     "GameTrace AI has a local test with a simulated account. One tap sends the same request twice after a network retry. The 100-coin reward should arrive only once that day. The ledger shows what happened.",
     "游戏测试 重复领取奖励 多发金币 网络重试 同一天 GameTrace AI", "Which game testing project reproduced duplicate daily rewards on a network retry?"),
    ("背包原来有 1,000 枚，领一次到 1,100。故障模式下重试后变成了 1,200。对照流水就会发现，同一个请求号下面记了两笔 100 枚。",
     "The wallet starts at 1,000 and reaches 1,100 on the first claim. In fault mode the retry leaves 1,200. Look at the ledger and you’ll see two credits of 100 under one request ID.",
     "为什么多了100枚 余额1200 账单 请求号 故障模式", "Why does the duplicate payout leave 1,200 coins in the wallet?"),
    ("修复模式下再试一次，余额停在 1,100，流水也只有一笔。这个本地案例只验证同日、同一请求的重发，第二天正常领取得另设用例。",
     "In fixed mode the retry leaves 1,100 coins and just one credit. This local case covers a same-day retry with the same request ID. A new day would need its own test.",
     "怎么验证修复 重试后 正确结果 余额1100 测试范围", "Fixed mode, correct balance and same-day regression scope"))

project("skylark", "Skylark 主题插件", "Skylark Theme", "peek",
    ("壁纸很喜欢，回答一长，字却跟背景混在了一起。小云雀想保留构图，又能调行距。DeepSeek Harness 的 Skylark 主题插件就把壁纸、玻璃效果和文字排版分开了。",
     "He liked his wallpaper, but long answers were hard to read against it. His Skylark theme for DeepSeek Harness separates wallpaper framing, glass effects and typography.",
     "Skylark 主题插件 界面设计 聊天壁纸 长文阅读 布局 DSH", "Skylark theme plugin for DeepSeek Harness, typography and wallpaper"),
    ("同一段话能在夜色玻璃、日间清透和专注阅读之间切换。试试最后一档，遮罩会变深，行距放到 1.9 倍，壁纸的裁切位置还留在原处。",
     "The same text can use a night glass, daylight or focus preset. Try the last one for a darker overlay and 1.9 line spacing while the wallpaper crop stays in place.",
     "三种主题预设 遮罩 行距 设置如何切换", "How do the three theme presets change reading?"),
    ("这一次在独立的 Windows Web 环境里离线装了插件，试过切换、导入、撤销和卸载。桌面窗口、系统剪贴板和真实模型消息还要另外验证。",
     "An isolated Windows web profile was used to check offline installation, switching, import, undo and removal. The desktop window, system clipboard and real model messages still need separate tests.",
     "插件 离线安装 验证范围 主题测试", "What did the isolated theme plugin tests cover?"))

project("panelroam", "PANELROAM", "PANELROAM", "hop",
    ("追完动画一季，又想接着看漫画？PANELROAM 把这两页放在同一本中英双语杂志里。这是小云雀和同学的课程项目，名字和纸本杂志的视觉风格是他定的。",
     "Finished the anime and looking for the manga? PANELROAM puts both in a bilingual magazine. Enze and a classmate built it for a course. He named it and chose the print-magazine look.",
     "动漫漫画网站 双语杂志 课程双人合作 PANELROAM", "PANELROAM bilingual anime and manga magazine, two-person course project"),
    ("沿着动画页的「系列关系」可以找到漫画。两页书签分开存，一边记「重听片尾曲」，一边标「下次接着读第 2 话」。同一浏览器再打开，备注还在。",
     "Follow the series links from an anime to its manga. Keep a note to replay the ending song on one bookmark and a chapter number on the other. The same browser remembers both.",
     "系列关系 两张书签 备注 收藏怎么用", "How are anime and manga linked? Separate bookmarks and notes"),
    ("8.7 分怎么排在 8.3 分后面？因为这张榜按加入清单的人数排。小云雀测试了翻页、筛选和排序说明，你可以在这一页把六部漫画按评分重新排一次。",
     "How can 8.7 rank below 8.3? This chart counts readers who added a title to a list. Enze checked pagination, filters and ranking labels. Try sorting the six manga by score.",
     "漫画排行榜 评分 排序 第13名 翻页 测试", "Why is the higher-rated manga lower on the chart?"))

# Ordering is editorial. Never infer a visitor profile outside the active tab.
INTERESTS = {
    "games": ("storm", "gametrace", "character"),
    "audio": ("character", "surf", "dialogue"),
    "music": ("sound", "music", "storm"),
    "anime": ("panelroam", "workbench", "character"),
    "art": ("workbench", "skylark", "panelroam"),
    "design": ("skylark", "panelroam", "workbench"),
    "ai": ("character", "workbench", "dialogue", "surf"),
    "research": ("surf", "dialogue", "character"),
    "testing": ("gametrace", "panelroam.3", "skylark.3"),
    "person": ("why", "bio", "favorites", "study", "goal"),
    "all": ("character", "storm", "workbench", "dialogue", "surf", "gametrace", "skylark", "panelroam"),
}

# The credits printed below each exhibit. GameTrace describes a demonstration only.
CREDITS = {
    "character": ("他在 Unity 里把模型对话、语音合成、表情控制和口型同步接到了一起。用到 C#、TTS 和 OVRLipSync。",
                  "He connected model replies, speech synthesis, expressions and lip sync in Unity using C#, TTS and OVRLipSync."),
    "storm": ("四个人一起做的游戏。小云雀用 Unity 和 C# 写事件逻辑和界面，把 20 个生活事件和 10 场面试串起来。比如手头不够钱，花不起的选项就会变灰。",
              "Enze built the Unity and C# event logic and UI for 20 life events and 10 interviews in a team of four. If you can’t afford an option, it’s disabled."),
    "workbench": ("小云雀定了一个有意思的比法，固定种子，把提示词的详略和 LoRA 的开关排成四张图。AI 开发的工作台记录了 3 个角色的 21 张试稿，其中 16 张就是这样分成 4 组的。",
                  "Enze designed a fixed-seed comparison of prompt detail with LoRA on and off. The AI-built tool tracked 21 studies of three characters, including 16 images in four comparison sets."),
    "dialogue": ("SURF 2025 是团队项目。他参与了 Python 和 Streamlit 听力工具的迭代，也参与了云服务器和数据库配置。老师修改好台本后，工具用 ElevenLabs 分角色合成语音。",
                 "On the SURF 2025 team, he helped develop the Python and Streamlit listening tool and configure its server and database. The tool uses ElevenLabs for the voices."),
    "surf": ("他在 SURF 2024 参与了团队的音频源分离实验，准备混合录音和参考声轨。用到 Python、PyTorch 和 Asteroid。",
             "In SURF 2024 he worked on mixtures and reference tracks for team audio separation experiments with Python, PyTorch and Asteroid."),
    "gametrace": ("小云雀选了游戏测试这个方向。这个每日奖励的本地案例由 AI 实现和联测，用到 Python、FastAPI、MySQL 和 pytest。",
                  "Enze chose the testing focus. AI implemented and tested the local daily-reward example using Python, FastAPI, MySQL and pytest."),
    "skylark": ("他提出了长文阅读和设置迁移的需求。DeepSeek Harness 的这个主题插件用到了 JavaScript 和 CSS。",
                "He specified the reading and settings transfer requirements. The DeepSeek Harness theme uses JavaScript and CSS."),
    "panelroam": ("这本杂志是他和同学一起做的。他取了名字、定了纸本杂志的风格，还检查了榜单排序、筛选和翻页。项目用 Vue 3、TypeScript、FastAPI 和 SQLite。",
                  "He named the magazine, chose its print style, and checked rankings, filters and pagination. The two-person project used Vue 3, TypeScript, FastAPI and SQLite."),
}
