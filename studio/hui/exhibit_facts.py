"""Short readings of the public portfolio's diagrams and demonstrations.

The source pair is a file in v6 and a searchable marker in that file. Targets
reuse the site's chapter IDs. Neither the browser nor a model chooses URLs.
"""
from dataclasses import dataclass
import re
import unicodedata


@dataclass(frozen=True)
class Fact:
    target: str
    ask: tuple[str, str]
    text: tuple[str, str]
    pattern: str
    source: tuple[str, str]


FACTS = {
    "character_smile": Fact(
        "character.2",
        ("虚拟人会有不同的笑吗？", "Can the avatar smile in different ways?"),
        ("我偏爱嘴角只扬一点的那种笑。小云雀用愉悦度、唤醒度和支配感三个值控制表情，同样是高兴，也能分出浅笑和兴奋的笑。",
         "I like the tiny smile best. Enze maps valence, arousal and dominance to the face, so even joy can come through as a quiet smile or an excited grin."),
        r"不同.{0,6}笑|笑.{0,8}(?:几种|区别|不同|程度)|浅笑|轻轻一笑|同样.{0,4}高兴|"
        r"唤醒度|支配感|愉悦度|(?<![a-z])pad(?![a-z])|smil\w*.{0,20}(?:different|vary)|"
        r"(?:different|vary|one way).{0,12}(?:smil|joy)|valence|arousal",
        ("catalogue.js", "轻轻一笑和兴奋地回应")),
    "character_sync": Fact(
        "character.3",
        ("虚拟人的同步组差多少？", "How close were the synchronous avatar calls?"),
        ("我得把单位切到毫秒才看得清。传统同步组两次调用只差 0.16 毫秒，常规异步组平均差 2.35 秒。计时从文本进入主流程开始，没算语音识别。",
         "Look at the units! The two calls were just 0.16 milliseconds apart in the synchronous test, versus 2.35 seconds on average in standard async. The clock started at text input, after speech recognition."),
        r"传统同步|同步(?:组|测试|实验|方案|和异步|与异步)|异步.{0,5}(?:和|与|比|对比)同步|"
        r"0\.16\s*(?:毫秒|ms)|\bsynchronous\b|\bsync (?:vs|versus|group|test)\b",
        ("exhibits.js", "同步组的两次调用只差 0.16 毫秒")),
    "character_cover": Fact(
        "character",
        ("虚拟人封面是实拍吗？", "Is the avatar cover a screenshot?"),
        ("封面那张是动漫方向的概念插画。想看他在 Unity 里接了哪些东西，我会接着翻后两张工程截图，里面能找到面部组件和表情参数。",
         "The cover is anime concept art. I’d flip ahead to the two Unity screenshots for a look at the actual project, including the facial components and expression controls."),
        r"(?:封面|海报|插画).{0,10}(?:实拍|截图|实机|真|模型|本人|画的|原图)|"
        r"(?:实拍|实机|模型).{0,6}(?:截图|封面)|(?:cover|poster).{0,24}(?:real|actual|screenshot|model|concept)",
        ("catalogue.js", "动漫方向概念插画 · 非模型实拍")),

    "storm_reply": Fact(
        "storm.2",
        ("脱口秀上认真回答呢？", "What if I answer earnestly on the talk show?"),
        ("认真回答，Florence 加 8，Cathy 和 Barbara 各减 6，另外两位不变。假如 Barbara 原来有 84 点，这句说完她就回到 78 了。",
         "An earnest answer gives Florence 8 points. Cathy and Barbara each lose 6. The other two stay put. If Barbara started at 84, this answer brings her down to 78."),
        r"认真(?:地)?(?:回|答|说)|诚恳(?:地)?回答|(?:answer|reply).{0,8}(?:earnest|serious)|"
        r"(?:earnest|serious).{0,8}(?:answer|reply)",
        ("catalogue.js", "'Answer earnestly'),-6,-6,0,0,8")),
    "storm_snap": Fact(
        "storm.2",
        ("脱口秀上发火呢？", "What if I snap back on the talk show?"),
        ("生气指责那一行，我第一眼只看见 Dorothy 加了 10。再往旁边一瞄，Cathy 和 Barbara 各减 6，Florence 也减了 4，只有 Edith 没变。",
         "I noticed Dorothy’s 10-point gain first. Then I looked across the row. Cathy and Barbara each lose 6, Florence loses 4, and only Edith stays put."),
        r"生气(?:指责|呢|了会|的话)|发火|发脾气|骂回去|指责主持人|snap(?:ping)? back|get angry|lose my temper",
        ("catalogue.js", "'Snap back'),-6,-6,10,0,-4")),
    "storm_cast": Fact(
        "storm",
        ("五种人格分别是谁？", "Who are the five personas?"),
        ("Cathy、Barbara、Dorothy、Edith 和 Florence，开局各有 50 点。五个人格轮流过同一个人的生活，一天换一次。连深夜买的东西都可能影响第二天。",
         "Cathy, Barbara, Dorothy, Edith and Florence each start at 50. They take turns running one life, a day at a time. Even a late-night purchase can affect tomorrow."),
        r"人格.{0,6}(?:是谁|有谁|都有|分别|叫|名字|哪几|哪些|初始|开局)|"
        r"哪(?:五|5|几)(?:个|种|位)?人格|开局.{0,8}(?:分|点)|"
        r"(?:who|name|list).{0,20}personas|personas?.{0,20}(?:names?|start)",
        ("catalogue.js", "开局时，每个人格都是 50 点")),
    "storm_boundary": Fact(
        "storm.3",
        ("人格刚好 90 点会输吗？", "Does a persona lose at exactly 90?"),
        ("卡在 90 点，险过。轮到明天接班的人格，低于 10 或高于 90 才会触发这个坏结局。刚好 10 点也在界内，我可不敢再往下减了。",
         "Right on 90? Just safe. The check is on tomorrow’s lead persona. Below 10 or above 90 triggers that ending, so exactly 10 is safe too. I wouldn’t risk losing another point."),
        r"(?:正好|刚好|恰好|恰巧|卡在|正是|刚到|等于|到达|正巧)\s*(?:10|90|十|九十)|"
        r"(?:10|90)\s*(?:点|分).{0,5}(?:输|安全|出局|结束|结局)|"
        r"(?:exactly|right (?:at|on)) (?:10|90)\b|(?:10|90) (?:points? )?(?:safe|lose|trigger)",
        ("catalogue.js", "低于 10 或高于 90")),

    "workbench_recipe": Fact(
        "workbench",
        ("CelFrame 样图的种子是多少？", "What seed was used for the CelFrame sample?"),
        ("玻璃山海那张样图，种子是 613988，画幅 1088 × 1088。顺着种子找到 KSampler，还能看见 er_sde 走了 28 步，引导强度是 5。",
         "The glass landscape used seed 613988 on a 1088 × 1088 canvas. Follow the seed to KSampler and you’ll find 28 steps with er_sde and a guidance scale of 5."),
        r"(?:样图|封面|山海|玻璃图).{0,12}(?:种子|画幅|宽高|多大|尺寸|像素|分辨率|采样|几步|参数)|"
        r"(?:种子|引导强度|画幅|分辨率).{0,6}(?:多少|多大|什么|几)|613988|er_sde|"
        r"(?:what|which).{0,12}(?:seed|sampler|resolution|dimensions)|"
        r"(?:sample|cover|landscape).{0,16}(?:seed|size|steps|resolution|dimensions|sampler)",
        ("exhibits.js", "613988")),
    "workbench_prompt": Fact(
        "workbench",
        ("CelFrame 封面为什么没人？", "Why are there no people on CelFrame’s cover?"),
        ("我也先去找人了。那张样图想画四块悬浮的方形玻璃，让日光透过去照到山海。负向提示词里特意写了人、脸、标志和文字，想把画面留给风景。",
         "I looked for a face too. The prompt asks for sunlight passing through four floating glass squares onto mountains and water. The negative prompt steers away from people, faces, logos and lettering."),
        r"负向(?:词|提示)|反向提示词|(?:样图|封面|山海|玻璃).{0,12}(?:没人|没有人|没画人|玻璃|提示词|画了什么)|"
        r"negative prompt|no (?:people|faces|figures)|(?:sample|cover).{0,14}(?:prompt|glass)",
        ("exhibits.js", "four floating transparent glass square plates")),
    "workbench_checks": Fact(
        "workbench.3",
        ("CelFrame 跑了多少测试？", "How many tests did CelFrame pass?"),
        ("2026 年 12 月 20 日的记录里，Windows 本机通过 367 项，跳过 1 项，浏览器 6 项全过。自选 LoRA 组合还没实机出图，这一笔得单独记。",
         "On December 20, 2026, 367 local Windows tests passed, 1 was skipped, and all 6 browser checks passed. I’d keep one caveat in view. Custom LoRA combinations still needed a real generation run."),
        r"(?:多少|几项|几组|跑了|通过|跳过).{0,8}(?:测试|检查)|"
        r"(?:浏览器|测试|检查).{0,8}(?:通过|跳过|几项|多少|全过|都过)|"
        r"how many (?:browser |local )?(?:tests?|checks?)|(?:browser |windows )(?:tests?|checks?)",
        ("catalogue.js", "367 项通过、1 项跳过")),

    "dialogue_example": Fact(
        "dialogue.2",
        ("台本用的是哪篇论文？", "Which paper does the script use?"),
        ("用的是小云雀自己的虚拟人毕设。他为这页新写了个例子，先问从哪一刻开始计时，再追一句，设好表情就会立刻播放吗？这一下，两个时间点就分开了。",
         "It’s Enze’s avatar thesis. He wrote this example for the page. First comes a question about when timing starts. Then someone asks if playback follows the expression immediately. Suddenly those two timestamps make sense."),
        r"(?:哪篇|哪一篇|用的什么|取材自什么|哪份).{0,5}(?:论文|文章|材料|毕设)|台本.{0,14}(?:毕设|虚拟人|哪来|什么例子|举例)|"
        r"(?:拿|用).{0,5}(?:毕设|毕业论文).{0,6}(?:示范|举例|对谈)|"
        r"(?:which|what) (?:paper|article|thesis)|(?:script|dialogue).{0,12}(?:example|avatar thesis)",
        ("exhibits.js", "这两项数据来自虚拟人毕业设计")),
    "dialogue_parts": Fact(
        "dialogue.2",
        ("双人台本里谁来追问？", "Who asks the follow-up in the script?"),
        ("这段示例里，提问和追问都交给女声，回答交给男声。我最喜欢第二次追问，刚听见表情设好了，就有人替我问，声音也来了吗？",
         "In this sample, the female voice asks both questions and the male voice answers. I like that second question. The moment we hear the expression is ready, someone asks if the sound is ready too."),
        r"(?:谁|哪一?个声部|男声|女声).{0,8}(?:追问|提问|发问|回答|读哪|念哪)|(?:台本|对谈).{0,8}(?:男声|女声|男女|分配声音)|"
        r"who (?:asks|voices|answers)|(?:male|female) voice|which voice",
        ("exhibits.js", "?'Male':'Female'")),
    "dialogue_caveat": Fact(
        "dialogue.3",
        ("论文对谈漏掉限定词会怎样？", "Why keep the qualifier in the dialogue?"),
        ("只听到「准确率提高了」，我会马上问，在哪儿测的？示例里补回了「在这组测试样本上」，这样听的人才知道这句话能用到哪里。",
         "If I hear “accuracy went up,” I want to know where they measured it. The example restores “on this test set” so listeners know exactly how far the claim goes."),
        r"限定(?:词|条件|语)|适用范围|(?:漏掉|补回).{0,6}(?:词|句|条件|范围)|准确率|同一份测试集|哪一句?话?.{0,5}(?:保留|不能剪)|"
        r"qualifi(?:er|cation)|test set|accuracy|scope of the claim",
        ("catalogue.js", "在这组测试样本上")),

    "surf_evidence": Fact(
        "surf.3",
        ("SURF 那张波形是实录吗？", "Is the SURF waveform a real recording?"),
        ("这张波形是网页上的数学示意图，方便把两条原声和混合声对着看。研究团队做过海报，网页上这组曲线不能拿来判断实际分离效果。",
         "The diagram lines up the two sources and their mixture. The team presented a research poster, but these illustrative waves can’t tell us how well the separation worked."),
        r"(?:波形|图|音频|声音|曲线).{0,10}(?:真实|实录|实测|录的|实验数据|示意|原始)|"
        r"(?:真实|原始|实测).{0,6}(?:录音|波形|数据)|海报.{0,6}波形|"
        r"(?:real|actual|recorded|experimental) (?:data|recording|audio|waveform)|waveforms?.{0,16}(?:real|illustrat|recorded)",
        ("catalogue.js", "一组示意波形，把两条原声和混合声放在同一条时间轴上")),
    "surf_marker": Fact(
        "surf.3",
        ("波形图竖线上的两个数是多少？", "What are the values at the waveform marker?"),
        ("竖线那一刻，A 是 +0.6，B 是 −0.6，加起来正好是零。往旁边挪一点，混合声又起伏了。光凭这一个零点，可猜不出原来藏着哪两个数。",
         "At the marker A is +0.6 and B is −0.6, so they add up to zero. Look just to either side and the mixture moves again. That one zero can’t reveal the two original values."),
        r"(?:竖线|采样值|零点|两个数).{0,10}(?:多少|什么|数|值|代表|意思|哪两)|"
        r"0\.6.{0,10}0\.6|(?:values?|numbers?|samples?).{0,18}(?:marker|vertical line)|"
        r"(?:marker|vertical line).{0,15}(?:mean|values?|numbers?)",
        ("exhibits.js", "A has a value of +0.6")),
    "surf_frequency": Fact(
        "surf.3",
        ("示意波形里哪条振动更快？", "Which waveform oscillates faster?"),
        ("B 更快。盯着相邻的两个波峰看，B 的峰挤得更近，A 的间隔就宽些。这里画的是示意信号，别急着替哪位说话人认领声线呀。",
         "B is faster. Look at the distance between two peaks. B’s are closer together, while A’s are farther apart. These are illustrative signals, so I wouldn’t assign them to particular speakers."),
        r"(?:快|慢|密|疏|频率|振动|震动|波峰间距).{0,8}(?:波形|声轨|振动|震动|更高)|"
        r"(?:波形|声轨|哪条|哪个|振动|震动|波峰).{0,10}(?:更快|更慢|振得快|快些|更密|间距|频率|隔得)|"
        r"(?:oscillates?|vibrates?|peaks?|waveforms?).{0,16}(?:fast|slow|closer|wider|frequency)|higher frequency",
        ("exhibits.js", "B oscillates faster")),

    "gametrace_click": Fact(
        "gametrace",
        ("GameTrace 是玩家点了两次吗？", "Did the GameTrace player tap twice?"),
        ("手指只点了一次，客户端却发了两次。这个本地例子里，模拟账号领取时网络卡了一下，客户端在同一天把相同请求号又发了一遍。",
         "One tap, two sends. In this local example a simulated account claims a reward, the connection stalls, and the client retries with the same request ID on the same day."),
        r"(?:点|按|点击)(?:了|过|击|第)?(?:几|[一两二12])(?:下|次|遍)|双击|连点|手滑|"
        r"(?:click|tap|press)\w* (?:it )?(?:twice|once|two times)|how many (?:clicks|taps)|double[ -]?(?:tap|click)",
        ("catalogue.js", "点了一次，发了两遍")),
    "gametrace_proof": Fact(
        "gametrace.2",
        ("核对金币只看余额够吗？", "Is the GameTrace balance enough evidence?"),
        ("我还会看请求号。故障模式里余额涨了 200 枚，关键是两笔各 100 枚的入账都挂在同一个请求号下。把这两行放在一起，才看得出是哪笔重复了。",
         "I’d check the request ID too. The wallet gains 200 coins in fault mode. The giveaway is that both 100-coin credits carry the same ID. Put those two lines together and the duplicate stands out."),
        r"(?:光|只)(?:看|查|核对).{0,5}(?:余额|背包)|余额.{0,8}(?:够|证明|说明|判断|证据)|"
        r"(?:怎么|如何)(?:看出|确定|确认|证明|判断).{0,8}(?:多发|重发|重复|多领)|"
        r"balance.{0,20}(?:enough|prove|sufficient|alone)|(?:prove|tell|confirm).{0,15}duplicate",
        ("exhibits.js", "共增加了 200 枚金币")),
    "gametrace_scope": Fact(
        "gametrace.3",
        ("每日奖励隔天还能领吗？", "Did GameTrace test next-day claims?"),
        ("隔天能不能正常领，这个案例还没回答。它只重放了同一天的同一个请求。我会把日期换到第二天，再单独测一次正常领取。",
         "That’s still an open question. This example only retries the same request on the same day. I’d run a separate test with a normal claim on the next day."),
        r"隔天|次日|第二天|跨天|跨日|明天.{0,6}(?:领取|再领|还能领)|"
        r"next[ -]day|following day|tomorrow|after midnight",
        ("catalogue.js", "换到第二天正常领取")),

    "skylark_read": Fact(
        "skylark.2",
        ("Skylark 看长文你选哪档？", "Which Skylark preset for long reads?"),
        ("长文我选「专注阅读」。遮罩加到 85%，行距拉到 1.9 倍。要是今天想多看两眼壁纸，就换「日间清透」，浅色模式里遮罩只有 12%，行距 1.75 倍。",
         "For long reads I pick Focus, with an 85% overlay and 1.9 line height. If I want to see more wallpaper, I switch to Daylight. In light mode that gives me a 12% overlay and 1.75 line height."),
        r"(?:看|读)(?:长文|长回答|长段|长篇)|(?:长文|长回答).{0,7}(?:选|哪|适合|建议|推荐|怎么调)|"
        r"(?:哪档|哪种|哪款|哪个).{0,8}(?:看字|看清|阅读|读起来|看壁纸)|"
        r"(?:日间清透|专注阅读).{0,8}(?:行距|遮罩|参数|多少)|long (?:repl\w+|reads?|answers?|text)|"
        r"(?:daylight|focus).{0,16}(?:overlay|spacing|line height)",
        ("exhibits.js", "日间清透把背景遮罩降到 12%")),
    "skylark_undo": Fact(
        "skylark.2",
        ("主题插件重启后还能撤销吗？", "Can I undo a Skylark change after restart?"),
        ("可以撤销上一次视觉设置的改动，重启后也行。我最怕换个预设还得重新对齐壁纸，好在壁纸文件和裁切位置都会保留。",
         "You can undo the last visual change even after a restart. I hate having to line a wallpaper up all over again, so I’m glad changing presets keeps both the file and its crop."),
        r"撤销|反悔|还原|恢复.{0,5}(?:壁纸|裁切|设置)|重启.{0,6}(?:保留|丢|还在)|"
        r"保留壁纸|壁纸.{0,10}(?:变|丢|保留|跑|重设|重选)|\bundo\b|revert|keep.{0,14}(?:crop|wallpaper)|"
        r"(?:crop|wallpaper).{0,10}(?:change|stay|reset)",
        ("catalogue.js", "上一次的视觉设置也能撤销")),
    "skylark_version": Fact(
        "skylark.3",
        ("主题插件在哪个版本测的？", "Which Skylark version was tested?"),
        ("我把两个版本号分开念。主题插件是 1.0.0-rc.1，本机用的宿主是 Windows 上的 DSH 0.2.1-rc.3 Web。Electron 桌面窗口还得另测。",
         "There are two version numbers here. The plugin was 1.0.0-rc.1, tested in a fresh DSH 0.2.1-rc.3 Web profile on Windows. The Electron desktop window still needed separate testing."),
        r"哪(?:个|一)?版|版本号|什么版本|宿主版本|桌面版|electron|"
        r"(?:which|what) (?:\w+ ){0,2}version|desktop (?:app|window|version)",
        ("catalogue.js", "DSH 0.2.1-rc.3")),

    "panelroam_chart": Fact(
        "panelroam.3",
        ("漫画榜第 13 名多了多少人？", "How many more readers did No. 13 have on the manga chart?"),
        ("课程演示的奇幻漫画榜里，第 13 名有 231,595 人加入清单，第 16 名有 211,789 人，差了 19,806 人。这回我先遮住评分看，顺序就好懂多了。",
         "In the course demo, No. 13 was on 231,595 lists and No. 16 was on 211,789. That’s a difference of 19,806. Cover the scores for a moment and the order makes sense."),
        r"(?:第\s*1[36]\s*名|关注|漫画榜|两部|清单).{0,12}(?:多少人|几人|人数|差多少)|"
        r"(?:多少人|人数).{0,10}(?:第\s*1[36]\s*名|清单|漫画)|"
        r"how many (?:more )?(?:people|readers|lists|members)|difference in (?:lists|members|readers)",
        ("panelroam.js", "19,806 人")),
    "panelroam_tie": Fact(
        "panelroam.3",
        ("漫画按评分重排，同分怎么办？", "How does the manga chart break ties?"),
        ("先盯住三个 8.3 分。只把演示里的六部按评分重排，原第 16 名凭 8.7 分跑到最前面，那三部同分的还是按原榜顺序排。",
         "Watch the three titles tied at 8.3. Sorting just these six by score moves the original No. 16 to the front with 8.7, and the three tied titles keep their original order."),
        r"同分|平分|评分相同|分数一样|都是\s*8\.3|按评分(?:重排|重新排)|重排.{0,6}(?:谁|第一|最前)|"
        r"\btie(?:s|d)?\b|sort(?:ing|ed)? by score|same (?:score|rating)",
        ("panelroam.js", "三部 8.3 分的漫画保留了原来的先后顺序")),
    "panelroam_class": Fact(
        "panelroam",
        ("PANELROAM 是哪门课做的？", "Which course was PANELROAM for?"),
        ("2026 年秋季的 ECE 590K。小云雀和同学一起做了这本双语动漫杂志，用 Codex 辅助开发和测试。我喜欢首页那两排封面，没想好看什么也能随手翻。",
         "It was ECE 590K in fall 2026. Enze and a classmate made the bilingual magazine with Codex helping with development and testing. I like the two rows of covers. You can browse without knowing what to pick."),
        r"哪(?:门|个|堂|一门)课|什么课|课程(?:名|号|编号)|590k|用.{0,5}codex|"
        r"(?:which|what) (?:course|class)|course (?:number|name)|use.{0,6}codex",
        ("panelroam.js", "ECE 590K")),
    "panelroam_example": Fact(
        "panelroam.2",
        ("书签示范选的是哪部动画？", "Which anime is in the bookmark demo?"),
        ("是《葬送的芙莉莲》。动画页能查制作公司和集数，顺着「系列关系」去漫画页，又能看作者和出版信息。想回去听片尾曲，我就留在动画那一页。",
         "It’s Frieren. The anime entry lists the studio and episode count. Follow Series relations to the manga for creators and publication details. If I’m going back for the ending song, I’ll keep the anime bookmark."),
        r"芙莉莲.{0,10}(?:书签|收藏页|示例|示范)|(?:书签|示范|示例|例子).{0,12}(?:哪部|哪一部|什么动画|什么漫画|芙莉莲)|"
        r"哪(?:一)?部(?:动画|漫画).{0,8}(?:示范|演示|书签)|"
        r"frieren.{0,14}(?:bookmark|demo|example)|(?:which|what) (?:anime|manga|title).{0,20}(?:example|bookmark|demo)",
        ("panelroam.js", "拿《葬送的芙莉莲》来说")),
}


# Without a current project, require a project-specific clue in addition to a
# matching question. Everyday words like "voice", "restart" or "tomorrow" alone
# should never pull someone into a demonstration they didn't ask about.
_CLUES = {
    "character": r"虚拟人|毕设|毕业设计|表情|同步组|传统同步|唤醒度|avatar|synchronous (?:test|calls?)",
    "storm": r"脱口秀|主持人|人格|persona\s*storm|personas?\b|talk show|barbara",
    "workbench": r"cel\s*frame|comfy|样图|613988|er_sde|lora|sample (?:image|seed)",
    "dialogue": r"(?<![a-z])surf[\s-]*2025(?!\d)|听力材料|论文对谈|台本|对谈|双人播客|dialogue|script\b|papers in two voices",
    "surf": r"波形|声轨|源分离|(?<![a-z])surf(?![a-z]|[\s-]*2025)|waveform|source separation",
    "gametrace": r"game\s*trace|每日奖励|金币|请求号|同日重发|daily reward|request id|coins?\b",
    "skylark": r"主题插件|(?<![a-z])skylark|日间清透|专注阅读|壁纸|夜色玻璃|theme plugin|wallpaper",
    "panelroam": r"panel\s*roam|动漫(?:杂志|网站)|漫画榜|奇幻漫画|漫画按评分|漫画.{0,6}清单|书签|590k|manga chart|bookmark",
}
_CREDIT = re.compile(
    r"负责|贡献|分工|技术栈|团队角色|用什么(?:技术|工具|语言)|谁(?:做|开发|写)|"
    r"\b(?:role|contribut\w*|responsib\w*|tech stack|who (?:made|built|wrote))\b", re.I)


def match_fact(q: str, slug: str) -> str:
    """Match a detail after the guide has checked permissions and attribution."""
    q = unicodedata.normalize("NFKC", q).strip()
    if not q or _CREDIT.search(q):
        return ""
    if slug:
        candidates = [slug]
    else:
        candidates = [key for key, clue in _CLUES.items() if re.search(clue, q, re.I)]
    matches = [
        key for key, fact in FACTS.items()
        if fact.target.split(".")[0] in candidates and re.search(fact.pattern, q, re.I)
    ]
    return matches[0] if len(matches) == 1 else ""
