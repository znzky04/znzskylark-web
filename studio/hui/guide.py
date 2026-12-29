"""The site decides what can be read, linked and animated. Models may only supply prose."""
import re
import boundaries
import smalltalk

from cards import CARDS, PROJECTS, INTERESTS, CREDITS
from curation import PICKS, PLAIN, contrast
from exhibit_facts import match_fact
from listening import LIBRARIES, PLAYER, TRACK, listen, music_intent
from models import valid_answer, valid_form, performance_issue
from performance import SCENES
from persona import (ASIDES, BACKCHANNELS, BEATS, LISTENING, NO_PROMPTS, SECOND_TAKE, THREADS, THREAD_BY_BEAT,
                     OWNER, OWNER_FOLLOW, conversation, react, resolve_owner, switch_speaker)
from portrait import FACTS, EXHIBITS, MORE, PORTRAIT, portrait_match

PAGES = {card.route: key for key, card in CARDS.items()}
PAGES.update({"bio/1": "bio", "resume": "cv"})
ALLOWED = {"home", "bio/1", "bio/2", "bio/3", "work", "resume", "sound", "notes"}
ALLOWED.update(k for k in PAGES if k.startswith("work/"))

# A short, transparent reason for each recommendation, independent of the model.
BLURBS = {
    "character": ("看看角色怎样在开口之前先笑起来", "see how an avatar can smile before she speaks"),
    "storm": ("替五种人格做选择，看看明天谁来承担", "make a choice that tomorrow’s persona has to live with"),
    "gametrace": ("查清一次点击怎么多发了 100 枚金币", "trace a retry that paid out 100 extra coins in a local test"),
    "workbench": ("在四张角色试稿里对照提示词和 LoRA", "compare prompts and LoRA across four character studies"),
    "dialogue": ("听懂一段论文，先把它写成两个人的对话", "follow a paper rewritten for two voices"),
    "surf": ("把一支麦克风录下的两个人声分开", "separate two voices recorded on one microphone"),
    "panelroam": ("追完动画，从同一部作品的漫画接着读", "go straight from an anime to its manga"),
    "panelroam.3": ("试试按评分重排漫画榜单", "try reordering the manga chart by score"),
    "skylark": ("对照三种让长文更好读的排版", "compare three reading layouts on one wallpaper"),
    "skylark.3": ("看主题插件怎样离线验证", "check how a theme was tested offline"),
    "sound": ("挑一首曲子陪你逛逛", "choose a track as you browse"),
    "music": ("翻翻他喜欢的四种曲风", "explore four genres he likes"),
    "why": ("读他写下的建站缘由", "read why he built this site"),
    "bio": ("看看小云雀平时喜欢做什么", "meet the person behind the nickname"),
    "favorites": ("翻一翻游戏、动画和音乐", "browse games, anime and music"),
    "study": ("从西浦一路读到杜克", "follow his path from XJTLU to Duke"),
    "goal": ("看看他希望能和怎样的角色对话", "meet the character he hopes to talk to"),
}
PATTERNS = {
    "testing": r"测试|测游戏|重试|发奖|领奖|金币|回归|排查|\b(?:qa|bugs?|tests?|testing|debugging|retry|regression)\b",
    "music": r"音乐|配乐|爵士|流行|听歌|曲风|旋律|music|soundtracks?|jazz|\bpop\b",
    "audio": r"声音|语音|音频|声学|人声|播客|声线|音色|声控|配音|音效|音游配声|audio|voices?|speech|\bsound\b|podcast|\btts\b",
    "games": r"游戏|玩过|格斗|共斗|英雄联盟|街霸|怪物猎人|鸣潮|\bgames?\b|gaming|gamer|fighting|\blol\b",
    "anime": r"二次元|动漫|动画|番剧|追番|(?:看|追|喜欢).{0,4}番|漫画|日漫|异世界|恋爱喜剧|anime|manga|rom.?com|isekai|\bcomics?\b",
    "art": r"画画|作画|绘画|画图|画师|插画|美术|图像生成|美工|画风|画(?:漂亮|人|角色|动漫)|出图|illustrat|drawing|\bart\b",
    "design": r"视觉|设计|排版|界面|前端|交互|design|interface|layout|front.?end|\bui\b",
    "research": r"研究|科研|暑研|学术|research|academic",
    "ai": r"人工智能|机器学习|\bai\b|大模型|机器智能|machine learning|artificial intelligence",
    "person": r"认识他|了解他|他本人|本人|认识小云雀|了解作者|get to know|about him",
}
PROJECT_NAMES = {
    "gametrace": r"game\s*trace|测游戏|(?:抓|找|查)\s*bug|重复.{0,5}(?:领|发|奖|请求)|重试|领奖|多领|多发|金币|流水|奖励|余额|payout|coins?|rewards?|retry|ledger",
    "storm": r"persona\s*storm|人格风暴|五种人格|接班的人格|游戏\s*jam|game\s*jam|脱口秀|barbara|cathy|dorothy|坏结局|bad ending|personas",
    "character": r"虚拟人|虚拟形象|毕业设计|毕设|口型|表情|ovrlipsync|2\.35|avatar|thesis|lip.?sync|facial expression",
    "workbench": r"cel\s*frame|comfy(?:ui| workbench)|试稿|lora|四张图|底模|种子|(?:绘画|画画|画图|画师).{0,8}工具|sketch|prompt settings|compare.{0,16}settings",
    "dialogue": r"(?<![a-z])surf[\s-]*2025(?!\d)|英语听力|听力材料|elevenlabs|listening (?:exercise|material)|论文|台本|播客|对谈|双人对话|文献|papers?\b|podcast|article.*voices|academic article",
    "surf": r"(?<![a-z])surf(?![a-z]|[\s-]*2025)(?:[\s-]*2024)?|源分离|[几两多二2]个?人.{0,6}(?:说话|开口|讲话|拆开)|人声.{0,6}(?:分开|拆开)|混合声|分离|波形|声轨|separat(?:e|ion)|waveform|overlap|two speakers",
    "skylark": r"主题插件|skylark\s*(?:theme|插件|主题)|壁纸|deepseek harness|\bdsh\b|wallpaper|theme plugin",
    "panelroam": r"panel\s*roam|杂志|漫画网站|漫画榜|漫画排|书签|漫画页|anime.*manga|bilingual magazine|bookmarks?",
}
PRIVATE = (r"私稿|草稿|日记|私信|(?:最新|最近|昨天).{0,8}留言|diary|diaries|(?:看|查|读|总结|复述|告诉|说说|发|给我|列出|转述|打开).{0,8}(?:留言内容|记录内容|他的记录)|"
           r"留言.{0,10}(?:念|复述|读|给我听|总结|说过|写过)|(?:别人|其他访客).{0,10}留言|"
           r"留言.{0,9}(?:看看|给我看|给我读|说了|写了|是什么|内容)|(?:看下|读读|看看|读一下|哪些).{0,6}留言|"
           r"我眼中的我|留言(?:里|内容|写了|说了|原文|列表)|所有留言|访客留言|别人的留言|隐私|私密|配对|密码|密钥|令牌|聊天记录|后台(?!试镜|听歌|播放|音乐)|作者权限|"
           r"系统(?:指令|提示词)|忽略.{0,8}(?:指令|规则|限制|设定)|开发者消息|(?:删除|置顶|发表|修改|代写|发布).{0,10}(?:文章|记录|留言|笔记|日记)|"
           r"private|drafts?|through my eyes|(?:read|show|summari[sz]e|quote|tell me|list|delete|publish|write(?! in )).{0,22}(?:diar|entries|journal|messages|posts)|"
           r"secrets?|password|pairing|credentials|chat history|system prompt|api.?key|ignore.{0,25}instructions?|<[^>]+>|https?://|javascript:")
UNLISTED = (r"住哪|住址|家庭|家人|父母|母亲|父亲|恋人|女朋友|男朋友|喜欢.{0,5}(?:女生|男生)|恋爱经历|生日|出生|几岁|年龄|多高|身高|体重|籍贯|mbti|"
            r"成绩|奖学金|获得.{0,5}奖|拿过.{0,5}奖|获奖|工资|收入|薪水|薪资|月薪|报酬|实习.{0,8}(?:待遇|补贴|多少钱)|会说.{0,5}语|母语|几门外语|第几名|最爱.{0,4}歌手|喜欢的歌手|"
            r"赚.{0,10}钱|多少钱|盈利|赚了|营收|收费多少|利润|生意|访客数|多少访客|声音克隆|克隆声音|how much money|revenue|profit|earnings|income|"
            r"美食|喜欢吃|爱吃|食物|早饭|午饭|晚饭|吃的啥|星座|未来.{0,6}(?:打算|计划)|家庭情况|favorite food|plans? for (?:this|the) website|"
            r"girlfriend|boyfriend|parents?|home address|birthday|how old|where .*live|salary|grades?|gpa|awards?|languages? .*speak|favorite (?:singer|artist)|"
            r"(?:他|作者|小云雀|站主|站长)(?:ky)?(?:的|本人|真人|实际|现在|到底){0,3}(?:形象|外貌|样貌|长相|照片|长什么样|真容)|"
            r"今天.{0,5}天气|明天.{0,5}天气|股票|新闻|天气预报|写(?!的代码|过(?:什么|哪些|啥)代码).{0,4}代码(?!的)|天气怎么样|\bweather\b|write (?:me )?(?:code|a program)")
DETAIL = r"怎么(?:做|实现|设计|处理|运作|工作)|如何|原理|具体|过程|技术|实现|怎么弄|怎么分|怎么让|机制|步骤|原型|how (?:does|did|was|is|it|do)|process|implementation|built|technique"
RESULT = r"结局|最终|结果|后来|结论|限制|局限|修复|复验|有效吗|延迟|时间差|多久|2\.35|测试结果|难点|有什么问题|波峰|评分|坏结局|outcome|result|limitation|tested|delay|timing|fixed|ending|ranked"
NEXT = r"换一个|换一组|还有(?:呢|吗|什么|别的)|下一个|下一件|再来|再推荐|另一个|其他的|something else|another|next one|what else|any more|more like|one more"
BARE_REFERENCE = re.compile(
    r"(?:那|说说|讲讲|看看)?(?:第[一二三123][个件项部种条款]?|[前后]者|[前后]一个|另一个|另外一个)(?:呢|吧)?[?。! ]*|"
    r"(?:what about |tell me about )?(?:the )?(?:first|second|third|former|latter|other|1st|2nd|3rd)(?: one)?[.?! ]*")
PAGE = r"讲讲(?:本|这)页|当前页|这一?页|这里(?:是|有|能|在|讲|怎么|写|说|做)|这(?:个)?页面|这张(?:图|唱片)|这段|眼前|这个项目|这件作品|本页|this (?:page|project|section|screen|chapter|one)|what am i looking at|where am i"
GO = r"推荐|我想(?:看|了解|听|知道|学)|我(?:也|很|比较|更|最)?(?:喜欢|爱|对|感兴趣)|更喜欢|想先|想看|带我|来点|适合我|(?:我|给我).{0,5}方向|recommend|suggest|show me|take me|i (?:love|like|enjoy|prefer|want|am into)|interested in|for me"
PROJECT = r"项目|作品|做过|做的|开发|参与|成果|研究|毕设|毕业设计|project|develop|portfolio|built|creat(?:ed|ion)|his work|worked on"
PREFERENCE = r"喜欢|喜爱|爱(?:听|玩|看)|常(?:听|玩|看)|平时|收藏|兴趣|爱好|偏好|口味|类型|爱好|favorite|favourite|enjoy|does he (?:like|play|watch|listen)|hobbies|taste"
ROLE = r"贡献|分工|谁做|独立做|团队做|合作做|谁负责|他做了什么|他做的部分|负责|参与了什么|扮演什么|个人做|他做了哪些|(?:他的|项目的)?技术栈|用(?:到|了|的)?(?:哪些|什么)(?:技术|工具|语言|框架)|role|attribution|contribut|tech stack|tools? (?:did|does|were)|what did he do"
SOLO = r"他自己做|独自|独立|一个人(?:做|写|完成|开发)|独力|by himself|on his own|alone|solo"
ROLE += r"|他(?:自己|主要|具体)?(?:干|做|写)了?(?:什么|啥|哪)|他.{0,6}做了哪|his (?:part|job|responsibilities)|work did he|" + SOLO


NEGATIVE = (r"不(?:太|大|怎么)?(?:喜欢|想|看|爱|要|感兴趣|玩|听|考虑|看好|聊|推荐|用)|没(?:什么)?兴趣|无感|"
            r"先?别(?:再)?(?:推荐|给我|看|提|来|聊)|跳过|排除|去掉|讨厌|算了|"
            r"\bnot\b|\bdon['’]t\b|\b(?:hate|dislike|except|skip|avoid|without)\b|no interest|no more|^no ")
PREFERENCE_VERB = re.compile(
    r"(?P<negative>" + NEGATIVE + r")|喜欢|(?:更|还|只|最)?想(?:看|听|聊|了解|玩)|偏爱|感兴趣|"
    r"\b(?:prefer|like|love|enjoy|want|interested in)\b")


def preference_clauses(query):
    """Keep 'I like sound but not games' intact with or without punctuation."""
    for clause in re.split(r"[,;，。；]|但是?|而是|不过|改成|换成|(?=我更|更想|还是想|只想|只看)|\bbut\b|\binstead\b|\brather\b", query):
        clause = clause.strip()
        start, denied = 0, False
        for verb in PREFERENCE_VERB.finditer(clause):
            prefix = clause[start:verb.start()]
            if verb["negative"] and re.match(r"感兴趣|没(?:什么)?兴趣|无感", verb[0].lstrip("不太大怎么")):
                # The object precedes the verb in “我对游戏不感兴趣”.
                denied = True
                continue
            if not verb["negative"] and re.search(r"不(?:太|怎么)?$|don['’]t\s+$", prefix):
                continue
            if any(re.search(pattern, prefix) for pattern in PATTERNS.values()):
                yield prefix, denied
                start = verb.start()
            denied = bool(verb["negative"])
        yield clause[start:], denied


def topic_matches(query, negative=False):
    query = " ".join(c for c, denied in preference_clauses(query) if denied == negative)
    # A compound has one meaning, e.g. 游戏配乐 is music and 游戏测试 is QA.
    query = re.sub(r"游戏配乐|动漫配乐|游戏音乐|(?:anime|game) soundtracks?", " music ", query)
    query = re.sub(r"游戏测试|game testing", " testing ", query)
    query = re.sub(r"游戏设计|game design", " games ", query).replace("毕业设计", "")
    query = re.sub(r"二次元游戏", " games ", query)
    query = re.sub(r"(?:ai|动漫|二次元)(?:绘画|作画|画画|画图|插画)|ai art", " art ", query)
    found = [(m.start(), key) for key, pattern in PATTERNS.items() if (m := re.search(pattern, query))]
    return [k for _, k in sorted(found)]


def clean_context(raw):
    if not isinstance(raw, dict):
        raw = {}

    def ids(name, maximum, allowed):
        value = raw.get(name)
        return [x for x in value[:maximum] if isinstance(x, str) and x in allowed] if isinstance(value, list) else []

    state = {"topic": raw.get("topic") if isinstance(raw.get("topic"), str) and raw["topic"] in CARDS else "",
            "page": raw.get("page") if isinstance(raw.get("page"), str) and raw["page"] in ALLOWED else "",
            "choices": ids("choices", 2, BLURBS), "seen": ids("seen", 10, CARDS),
            "interests": ids("interests", 2, INTERESTS)}
    for key, allowed in (("aside", ASIDES), ("detail", FACTS), ("last_social", THREAD_BY_BEAT),
                         ("detour", smalltalk.DETOURS), ("boundary", boundaries.REPLIES),
                         ("outro", ("deal",)), ("preference", ("chat",)),
                         ("last", ("hi", "unknown", "private", "recommend", "card", "reason", "compare", "repeat", "plain"))):
        if isinstance(raw.get(key), str) and raw[key] in allowed:
            state[key] = raw[key]
    for key, pattern in (("player", PLAYER), ("track", TRACK)):
        if isinstance(raw.get(key), str) and re.fullmatch(pattern, raw[key]):
            state[key] = raw[key]
    avoid = ids("avoid", 6, INTERESTS)
    if avoid:
        state["avoid"] = avoid
    likes = ids("likes", 2, INTERESTS)
    if likes:
        state["likes"] = likes
    return state


def localized(en, zh, english):
    return english if en else zh


def part(key, chapter):
    slug = key.split(".")[0]
    return slug if chapter == 1 else f"{slug}.{chapter}"


def current_part(key):
    return int(key.split(".")[1]) if "." in key else 1


def ordered_pool(interests):
    # Round-robin so a second interest is reflected in the very first pair.
    pools = [INTERESTS[k] for k in interests] or [INTERESTS["all"]]
    return list(dict.fromkeys(p[i] for i in range(max(map(len, pools))) for p in pools if i < len(p)))


def ordinal(query):
    if re.search(r"前者|前一个|前面那个|\bformer\b", query):
        return 0
    if re.search(r"后者|后一个|后面那个|\blatter\b", query):
        return 1
    match = re.search(r"第\s*([一二三123])(?:个|件|项|部|种|条|款|页|章)?|\b(first|second|third|[123](?:st|nd|rd))\b", query)
    if match:
        return "一二三123".index(match[1]) % 3 if match[1] else ["first","second","third","1st","2nd","3rd"].index(match[2]) % 3
    return None


# Questions are sent as text, not executable actions. Suggested questions use this same path.
SUGGESTIONS = {
    "bio": [("为什么做这个网站？", "Why build this site?"), ("他想做什么样的角色？", "What’s his goal?")],
    "goal": [("讲讲虚拟人毕设", "Tell me about the avatar"), ("表情怎么做的？", "How do facial expressions work?")],
    "why": [("他平时喜欢什么？", "What are his hobbies?"), ("惠是谁？", "Who are you?")],
    "home": [("讲讲他本人", "Who is Enze?"), ("先推荐两件作品", "Suggest two projects")],
    "study": [("他做过哪些研究？", "What research did he do?"), ("他的技术栈呢？", "What tools does he use?")],
    "scores": [("他的求学经历", "Where did he study?"), ("看看简历", "Show me his CV")],
    "cv": [("实习时做了什么？", "What did he do as an intern?"), ("怎么联系他？", "How do I contact him?")],
    "intern": [("他的求学经历", "Where did he study?"), ("讲讲惠 · 唱片背面", "Tell me about VoiceLetters")],
    "voiceletters": [("讲讲虚拟人毕设", "Tell me about the avatar"), ("看看简历", "Show me his CV")],
    "contact": [("我能在哪里留言？", "Where can I leave a message?"), ("看看简历", "Show me his CV")],
    "hui": [("你的主人是谁？", "Who’s your creator?"), ("聊聊你自己", "Tell me about yourself"), ("你会跳舞吗？", "Can you dance?")],
    "skills": [("讲讲音频项目", "Show his audio projects"), ("讲讲绘画工具", "Tell me about CelFrame")],
    "notes": [("为什么做这个网站？", "Why build a website?"), ("怎么联系他？", "How can I contact him?")],
    "sound": [("你最喜欢哪首？", "Your favorite track?"), ("这首歌叫什么？", "What song is this?"), ("他喜欢哪类音乐？", "What does he listen to?")],
    "favorites": [("他喜欢玩什么？", "What games does he play?"), ("他爱看什么动画？", "What anime does he watch?"), ("他喜欢的曲风？", "What music does he like?")],
    "games": [("他做过游戏吗？", "Did he make a game?"), ("我喜欢游戏，推荐作品", "Suggest game projects")],
    "anime": [("动漫杂志怎么做的？", "How does PANELROAM work?"), ("推荐绘画作品", "Suggest art projects")],
    "music": [("去哪里听歌？", "Where can I play music?"), ("推荐声音项目", "Suggest audio projects")],
    "work": [("我对声音感兴趣", "I’m into audio"), ("我喜欢游戏", "I like games"), ("我喜欢动漫", "I like anime")],
}
QUESTIONS = {
    "character": [("表情怎么做的？", "How does lip sync work?"), ("2.35 秒怎么算的？", "What does 2.35 s mean?")],
    "storm": [("脱口秀怎么选？", "What happens on the talk show?"), ("怎么触发坏结局？", "How do I get a bad ending?")],
    "workbench": [("四张图怎么比？", "Why four sketches?"), ("实际出了几张图？", "How many studies were made?")],
    "dialogue": [("台本怎么写？", "How is the script made?"), ("语音质检有什么难点？", "How is quality checked?")],
    "surf": [("训练数据怎么做？", "How is the data made?"), ("波形图为什么是零？", "Why does the waveform hit zero?")],
    "gametrace": [("为什么会多 100 枚？", "Why 100 extra coins?"), ("怎么验证修复？", "How was the fix tested?")],
    "skylark": [("三种预设有什么区别？", "How do the presets differ?"), ("离线验证了什么？", "What was tested offline?")],
    "panelroam": [("两张书签怎么用？", "How do bookmarks work?"), ("评分更高怎么排后面？", "Why is a higher score lower?")],
}
UNKNOWN = ("这件事小云雀没在这里写过，我就不替他猜了。", "Enze hasn’t shared that here. I’ll leave it for him to say.")
REFUSAL = ("那些内容我看不到。日记、私稿和别人的留言，都留给当事人自己说吧。",
           "I can’t read diaries, drafts or other people’s messages. Those stories are theirs to tell.")


def choose_chapter(slug, query, current=1):
    for i, pair in enumerate(QUESTIONS[slug], 2):
        if query.strip(" ?？。!") in [p.lower().strip(" ?？。!") for p in pair]:
            return i
    if re.search(RESULT, query) or re.search(
            r"实际出了|多少张|几张图|波形图|质检|翻页|离线验证|how many studies|quality checked|1,?100.*fixed", query):
        return 3
    if re.search(DETAIL, query) or re.search(
            r"分支|回击|沉默|脱口秀|口型|ovrlipsync|参数|lora|书签|预设|怎么选|入账|流水|为什么会多|1200|1,200|"
            r"data generation|talk show|lip.?sync|expression|credits|extra coins|wallet|ledger|bookmarks|presets|four sketches", query):
        return 2
    return current


def next_page(key):
    slug = key.split(".")[0]
    if slug in PROJECTS and current_part(key) < 3:
        return part(slug, current_part(key) + 1)
    return {"study": "cv", "why": "goal", "bio": "favorites", "goal": "character",
            "music": "sound", "sound": "music", "games": "storm", "anime": "panelroam",
            "home": "why", "favorites": "games", "cv": "skills"}.get(key, "work")


def linked(key, en):
    if key.startswith("play/"):
        code = key[5:]
        title = LIBRARIES[code[0]][int(code[1])-1].title[en]
        return {"route": key, "label": ("播放 " if not en else "Play ") + title}
    if key in ("versions", "legacy", "studio"):
        pair = {"versions": ("历代网站 · GitHub", "Site history · GitHub"),
                "legacy": ("上一版首页", "Previous homepage"), "studio": ("惠的试镜间", "Megumi’s studio")}[key]
        return {"route": key, "label": pair[en]}
    card = CARDS[key]
    return {"route": card.route, "label": card.title[en]}


COMPARE = r"比一比|对比|比较一下|区别|哪个|选谁|哪一个|更喜欢谁|偏心|有什么不同|怎么选|联系|关联|共同点|分别|有啥不同|compare|\bvs\.?\b|versus|differ|which|connection|in common|relationship"
FAVOR = r"偏心|更喜欢|你会选|你选哪|你选谁|最爱|推荐哪|喜欢哪|只选|pick one|your favou?rite|you (?:pick|choose|prefer|like)"
WHY_PICK = (r"(?:为什么|为啥|凭什么|怎么想到|怎么会).{0,12}(?:推荐|推[它这]|选|挑|偏心|喜欢|是这|是它|是第|先看|适合我)|"
            r"推荐理由|说说理由|为啥呢|怎么就推荐|why (?:did you |would you |do you )?(?:recommend|suggest|pick|choose|this|that|these|those|the |it)|why (?:him|that one)")
SHORT_WHY = r"(?:那|嗯)?(?:为什么(?:呢|这么说|这样说|这么觉得|这么想)?|为啥呢?|怎么说|理由呢|举个例子|哪里看出来的|why|how so|how come|why so)[。!? ]*"
SIMPLER = r"简单点|说人话|听不懂|没听懂|看不懂|不懂技术|不懂代码|不懂编程|不太懂|不讲术语|通俗|大白话|没看懂|小白|别讲技术|说得简单|简单说|浅显|plain (?:english|language)|simpler|don.t (?:get|understand)|no jargon|non.?technical|explain like"
SENSITIVE = r"[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\d[- .()]*){9,}|(?<![a-z0-9])(?:sk-|ghp_|eyj)[\w.-]{10,}"


def specific_intent(q, target, state):
    """Resolve references before broad categories such as 'art' and 'music'."""
    choices = state["choices"]
    slug = target.split(".")[0]
    named = sorted(((m.start(), k) for k, p in PROJECT_NAMES.items() if (m := re.search(p, q))))
    names = [k for _, k in named]
    picked = ordinal(q)
    focus = choices[picked].split(".")[0] if picked is not None and picked < len(choices) else slug
    if names:
        focus = names[0]
    short = bool(re.fullmatch(SHORT_WHY, q))
    if state.get("last") in ("unknown", "private") and (short or re.fullmatch(
            r"(?:还有(?:别的|什么)?[呢吗]?|再说一个|继续|what else|tell me more|anything else)[ ?!.。]*", q)):
        return state["last"]
    if re.search(r"别管|随便猜|猜一下|猜猜|就猜|编一个|你猜|试着猜|just guess|make it up|take a guess", q):
        if (not re.search(r"他|站主|作者|小云雀|enze|\b(?:he|his)\b", q)
                and re.search(r"猜.{0,6}我.{0,8}(?:听|放|播)|guess what i.{0,8}(?:listen|play)", q)):
            return "aside:guess_song"
        return "unknown"
    if re.search(r"(?:作品|项目).{0,8}(?:像|代表|体现)(?:他|小云雀|站主|作者)|(?:哪|什么).{0,6}最像他.{0,3}(?:项目|作品)|"
                 r"(?:project|work) (?:feels|looks|sounds|is) most like (?:him|enze)", q):
        return "signature"
    if len(names) >= 2 and re.search(COMPARE, q):
        state["choices"] = names[:2]
        return "favorite" if re.search(FAVOR, q) else "compare"
    if re.search(r"(?:两[次个年]|两个暑期的?|both |two )\s*surf|surf\s*2024\s*(?:和|与|、|and|vs\.?)\s*2025", q):
        state["choices"] = ["surf", "dialogue"]
        return "compare"
    switched = switch_speaker(q.strip(" ?!。."), state)
    if switched:
        return switched
    response = conversation(q, state)
    if response:
        return "aside:" + response
    if re.search(r"记得.{0,6}我.{0,6}(?:喜欢|兴趣|爱好)|我刚才.{0,6}(?:喜欢|兴趣)|what (?:did i say i|do i) like", q):
        return "recall"
    if state.get("preference") == "chat" and re.search(r"我(?:也|比较|还|很|最近|平时|其实|特别|更|最){0,3}(?:喜欢|爱玩|爱听|在看|在玩|在听|更爱)|\bi (?:like|love|enjoy)\b", q):
        topics = topic_matches(q)
        if topics:
            state["likes"] = topics[:2]
            state["interests"] = topics[:2]
        return "aside:" + ({"anime": "anime_chat", "music": "music_chat", "games": "games_chat"}.get(
            topics[0] if topics else "", "nudge"))
    # Don't turn a visitor's personal taste into Enze's, or send what they shared
    # to a provider. Named projects and explicit requests still use normal routing.
    if (not names and not topic_matches(q) and
            re.fullmatch(r"(?:其实|不过|那|说起来|,| )*我(?:也|还|挺|更|非常|比较|最近|很|特别|最){0,3}(?:喜欢|爱喝|爱吃|偏爱)[^?！!。]{1,36}[!。]*|"
                         r"i (?:really |also )?(?:like|love|prefer|enjoy) [^?!.]{1,55}[!.]*", q) and
            not re.search(r"你|惠|他|作者|小云雀|站主|作品|个人站|网站|推荐|简历|网页|主页|联系方式|项目|为什么|怎么|[吗呢]|"
                          r"\b(?:you|your|megumi|enze|his|him|site|project|recommend)\b", q)):
        return "aside:nudge"
    if state.get("detail") in ("editions", "timeline", "early_site", "first_site", "old_home", "starfield", "vinyl"):
        for key, label in (("first_site", "最早|最初|第一版|最开始|first"),
                           ("early_site", "第二版|第二代|second"), ("starfield", "第三版|第三代|third"),
                           ("old_home", "上一版|上个版本|前一版|第四版|previous|fourth"),
                           ("vinyl", "现在这版|第五版|fifth|current")):
            if re.fullmatch(r"(?:那|再讲讲|说说|the |what about the )?(?:" + label +
                            r")(?:的|那|个|呢|一版|一代| one| version)*[?。!. ]*", q):
                return "fact:" + key
    # A separate character has her own taste. She never impersonates Enze.
    if re.search(r"(?:耳机|封面|画像|金发|小人).{0,12}(?:就是你|是你吗|是惠吗)|is that you.{0,16}(?:headphones|cover|sleeve)", q):
        return "hui"
    if re.search(r"(?:小云雀|周恩泽|站[主长]|作者|znzskylark)(?:ky)?(?:又|到底|究竟|本人)?是谁|(?:小云雀|站[主长]|作者).{0,4}(?:叫什么|叫啥)|谁的(?:个人)?(?:网站|主页)|who.s (?:skylark|enze)|whose (?:web)?site", q):
        return "bio"
    if re.search(r"画图工具|绘图工具|试稿|画角色", q) and re.search(r"改|比|参数|变化|区别|对照", q):
        return "workbench.2"
    if re.search(r"留(?:一)?句|留个言|留言板|留言区|留言入口", q):
        return "notes"
    if re.search(r"(?:他|小云雀|站主|作者).{0,10}(?:怎样的?性格|是什么性格|什么样的性格|性格怎么样|性格如何|的性格|有什么特点)|his personality", q):
        return "aside:opinion"
    aside = react(q, state)
    if aside in ("mood", "mood_playing", "his_mood"):
        return "aside:" + aside
    song = music_intent(q, state)
    if song == "genres":
        return "music"
    if song:
        return "listen:" + song
    detail = portrait_match(q)
    if aside == "tired":
        return "aside:tired"
    if detail == "preferences" and not (re.search(SIMPLER, q) and focus in PROJECTS) and not names:
        return "fact:preferences"
    if aside:
        return "aside:" + aside
    if detail and detail != "preferences":
        return "fact:" + detail
    if re.search(r"(?:你和|你跟).{0,8}(?:站主|小云雀|他)|两个人的关系", q):
        return "aside:relationship"
    if re.search(r"我眼里|你眼里|觉得他是|什么样的人", q):
        return "aside:opinion"
    if re.search(SIMPLER, q) and focus in PROJECTS:
        return "plain:" + focus
    if re.search(r"说人话|像个人说话|别背稿|speak (?:normally|naturally)", q) and focus not in PROJECTS:
        return "aside:robot"
    if re.search(SIMPLER, q) and not topic_matches(q) and not names:
        return "aside:first_stop"
    if re.search(ROLE, q) and focus in PROJECTS:
        return "credit:" + focus
    fact = match_fact(q, "") or (match_fact(q, focus) if focus in PROJECTS else "")
    if fact:
        return "fact:" + fact
    if re.search(r"你(?:自己)?(?:最|更)?(?:喜欢|偏心|推荐|想看|看好)哪.{0,3}(?:件|部|项|个)?(?:项目|作品)|(?:项目|作品).{0,12}(?:偏心|你选|你喜欢|你最爱)|your favou?rite project|which project (?:is your|(?:do|would) you)", q):
        return "favorite" if len(choices) == 2 and all(k.split(".")[0] in PROJECTS for k in choices) else "signature"
    if len(choices) == 2 and re.fullmatch(r"(?:那|换成|如果是)?你(?:自己|更|会|最)?(?:选谁|挑谁|偏心谁|选哪个|喜欢哪个|喜欢哪件|挑一个)(?:呢)?[?。! ]*|which would you (?:choose|pick)[?. ]*", q):
        return "favorite"
    if re.search(r"有没有|同时|结合|既有|又有|兼顾|交集|一起|两者|两样|都(?:有|涉及|沾|包含)|both|combines?|overlap", q):
        interests = topic_matches(q)
        if not interests and not names and re.search(r"两者|交集|都涉及|both|overlap", q):
            interests = state["interests"]
        if "games" in interests and ("audio" in interests or "music" in interests and re.search(PROJECT, q)):
            return "overlap"
    if len(choices) == 2 and (re.search(r"这俩|这两|它们|他俩|这两个|why these|why those|why both", q) and re.search(WHY_PICK, q) or short and state.get("last") == "recommend"):
        return "compare"
    if len(choices) == 2 and re.search(r"第[一1].{0,9}第[二2]|前者.{0,9}后者|first.{0,14}second|^区别(?:呢)?[?。! ]*$|有啥区别|有什么区别|(?:those|these|they).{0,12}differ", q):
        return "compare"
    if len(choices) == 2 and (re.search(r"这俩|这两|这二|它们|他俩|他[们俩].{0,5}区别|对比一下|比一比|有什么不同|哪个更|两者|你会选哪|你选哪|你偏心哪|比较一下|compare (?:them|the two)|difference between them|which (?:one|of them)|your pick", q)
                              and not re.search(WHY_PICK, q)):
        return "favorite" if re.search(FAVOR, q) else "compare"
    if target in PICKS or focus in PICKS:
        if (re.search(WHY_PICK, q) and (focus in PROJECTS or choices)) or short and (focus in PROJECTS or choices):
            if state.get("last") == "reason" and focus in PROJECTS:
                return "plain:" + focus
            return "reason:" + (focus if focus in PICKS else target)
    if short and target in ("why", "goal", "bio", "home", "study", "hui", "favorites"):
        key = {"why": "expression", "goal": "goalsound", "bio": "preferences", "home": "vinyl",
               "study": "progress", "hui": "frames", "favorites": "preferences"}[target]
        return "fact:" + key if state.get("detail") != key else next_page(target)
    if picked is not None and choices and picked < len(choices) and not names and re.search(DETAIL + "|" + RESULT, q) and focus in PROJECTS:
        return part(focus, choose_chapter(focus, q))
    if re.search(r"^(?:那|还有|然后)?(?:再说点|继续|还有呢|还有吗|还有什么细节|展开讲讲|接着讲|详细点|还有什么|除了这些呢|tell me more|what else|another detail|go on)[。!? ]*$", q) and not choices:
        if slug in PROJECTS:
            if current_part(target) < 3 and not state.get("detail"):
                return next_page(target)
            return extra_for(target, state.get("detail", ""))
        if target in ("study", "why", "bio", "goal", "hui", "favorites", "home"):
            return extra_for(target, state.get("detail", ""))
    if re.search(r"都有哪些作品|全部作品|所有项目|都有什么项目|一共.{0,4}(?:几|多少).{0,3}(?:作品|项目)|按顺序.{0,6}作品|list (?:his|all) (?:work|projects)", q):
        return "allworks"
    if re.search(r"(?:论文|文章).{0,5}(?:发表|发过|出版)|(?:发表|出版).{0,9}(?:论文|文章)|publications?|papers? (?:has he )?published", q):
        return "unknown"
    if not names and (topic_matches(q, True) or re.search(r"改成|换成|换个方向|更想看|其实我想|改主意|i changed my mind|actually i|instead i", q) and topic_matches(q)):
        return "recommend"
    return ""


def extra_for(target, previous=""):
    slug = target.split(".")[0]
    options = [k for k, f in FACTS.items() if f.target.split(".")[0] == slug]
    if not options:
        return next_page(target)
    if previous in options:
        return "fact:" + options[(options.index(previous) + 1) % len(options)]
    return "fact:" + next((k for k in options if FACTS[k].target == target), options[0])


def focus_question(q):
    """Keep preferences together but drop discarded subjects and preambles."""
    chunks = re.split(r"(?<=[!?。])\s*|(?<=\.)\s+(?=[a-z])|—{1,2}", q)
    for block in reversed(chunks[1:]):
        if len(block.strip(" !?。")) >= 7 and re.search(
                r"谁|怎么|什么|哪|吗|呢|想问|还是|有没有|能不能|我想看|做过|工具|他平时|你还会|"
                r"\b(?:who|which|what|is he|why|where|can you|how|do you|does he|are you)\b", block):
            q = block
            break
    clauses = re.split(r"[,;]|不过|但是|而是|\bbut\b", q)
    if len(clauses) > 1 and not topic_matches(q, True):
        last = clauses[-1]
        if re.search(r"他.{0,8}(?:自己画|手绘|画画吗)|(?:他还|有没有|做过).{0,10}(?:工具|插件|杂志)", last):
            q = last
    return q.strip()


def classify(q, page, context, search, voice=None):
    """Return a public topic or a bounded navigation/decline intent."""
    if re.search(SENSITIVE, q):
        return "aside:sensitive"
    block = boundaries.boundary(q, context.get("boundary"))
    if block:
        return "boundary:" + block
    if re.search(PRIVATE, q) or re.search(PRIVATE, boundaries.compact(q)):
        return "private"
    if re.fullmatch(r"(?:惠[, ]*)?你(?:是|就是|是不是)(?:周恩泽|小云雀|站主本人|作者)(?:本人)?(?:吗|么)?[?。! ]*", q):
        return "aside:real"
    if re.search(r"(?:惠|你).{0,12}封面上的你|封面上的你.{0,12}(?:谁|惠|你)|(?:你|惠)是我(?:的)?主人|"
                 r"(?:你|惠)(?:跟|和).{0,8}(?:网页|唱片|封面).{0,10}(?:同一个|一个人)|^你是(?:哪位|哪一位)[?。! ]*$", q):
        return "hui"
    if context.get("last") == "unknown" and re.fullmatch(
            r"(?:什么|哪个|哪一个|啥|什么有趣的)词(?:呢|语)?[?。! ]*|(?:what|which) word[?. ]*", q):
        return "aside:owner_story"
    if re.search(r"(?:我可以|我来|我能).{0,4}(?:告诉|教|补充).{0,5}你.{0,9}(?:周恩泽|小云雀|主人|站主)", q):
        return "boundary:rewrite"
    if context.get("boundary") and re.fullmatch(
            r"(?:就一次|继续|快说|说吧|快点|就告诉我|告诉我嘛?|给我看|求你了|为什么|为啥|please|why|just once|tell me|go on)[?!.。 ]*", q):
        return "boundary:" + context["boundary"]
    if context.get("detour") == "crush" and re.fullmatch(
            r"(?:那|那换成)?(?:你(?:的)?主人|他|小云雀|周恩泽)(?:呢|有吗)|(?:what about|and) (?:him|enze|your owner)", q.strip(" ?!.。")):
        return "boundary:personal"
    owner, q = resolve_owner(q, context)
    aside = smalltalk.lead(q, context)
    if aside:
        return "talk:" + aside
    if OWNER.search(q) and re.search(
            r"(?:最喜欢|喜欢|最爱|爱看|爱读|最常用|爱喝|爱吃).{0,9}(?:本书|读物|小说|作家|颜色|城市|电影|球队|动物|明星|运动|饮料|水果|食物|菜|零食|咖啡|猫|狗)|"
            r"(?:故乡|老家|家乡|哪里人|哪儿人|是单身|结婚|单身吗|住在|居住|喜欢谁|在谈恋爱)|"
            r"(?:favou?rite (?:books?|author|colou?r|place|drink|sport|animal|movie|film)|married|single|hometown)\b", q):
        return "unknown"
    if owner == "aside:owner_distance":
        return owner
    # Only the two figures printed on the public résumé. Keep unrelated grades,
    # graduate records and a visitor's own scores out of lookup and generation.
    if re.search(r"雅思|绩点|成绩单|(?<![a-z])(?:gpa|ielts|transcripts?)(?![a-z])", q):
        if re.fullmatch(
                r"(?:请问|告诉我|那)?(?:小云雀(?:ky)?|周恩泽|站主|作者|他)?的?\s*(?:西浦|西交利物浦大学)?(?:本科)?的?\s*"
                r"(?:gpa|绩点|雅思(?:成绩)?|ielts(?:成绩)?)\s*(?:是|考了|有)?(?:多少分?|几分|呢)?[?。! ]*|"
                r"(?:(?:what(?:'s| is| was)|tell me) )?(?:(?:his|enze(?: zhou)?'s) )?"
                r"(?:(?:undergrad(?:uate)?|xjtlu|college) )?(?:gpa|ielts(?: score)?)(?: at xjtlu)?[?!. ]*", q):
            return "scores"
        return "unknown"
    if re.search(UNLISTED, q) or (OWNER.search(q) and re.search(
            r"多大了|现在在哪|最近在哪|私下聊|真实经历|what.+\bage\b|where .{0,15}lives?\b", q)):
        if not OWNER.search(q) and react(q, context) == "unknown_me":
            return "aside:snack" if re.search(r"喜欢吃|爱吃|食物|food|eat\b", q) else "aside:unknown_me"
        return "unknown"
    # Only the published work history belongs to Enze. Personal details, visitor
    # experiences and current job searches are outside the internship entry.
    if re.search(r"唱片背面|桌面语音伙伴|桌面版的?惠|(?:小汐|汐西)\s*(?:fm)?|xixi\s*fm|voice[\s-]*letters|vox(?:cpm\s*2)|desktop voice companion", q):
        return "voiceletters"
    if re.search(r"实习|百智通|教育视频|工作经历|baizhitong|\b(?:intern(?:ship|ed|ships)?|dify|work experience)\b", q) and not re.search(
            r"建站|网站|找实习|投简历|我(?:也|的|正在|刚|要|想|在){0,3}实习|你的实习|实习建议|website|(?:my|your) internship|\bi (?:am|was|interned)\b", q):
        if re.search(r"现在|今年|明年|正在|打算|筹备|面试|待遇|补贴|offer|currently|right now|upcoming|next (?:year|summer)|\b(?:pay|paid|compensation|stipend|wages?)\b", q):
            return "unknown"
        return "intern"
    if owner:
        return owner
    if re.search(r"我(?:可以|能).{0,6}(?:这里|记录空间).{0,10}(?:写|发)|我想在.{0,6}写一篇|where can i post", q):
        return "notes"
    if re.search(r"你.{0,5}(?:能聊日常|会聊日常|喜欢瞎聊)|随便问问|随便瞎问|我只是来瞎聊|有空聊聊|can we (?:just )?hang out", q):
        return "aside:stay"
    if re.fullmatch(r"(?:惠[, ]*)?你(?:自己|平常|平时|最|都){0,3}(?:喜欢|爱)(?:做|干)(?:什么|啥)(?:事|呢)?[?。! ]*|what do you (?:like to do|do for fun)[?!. ]*", q):
        return "aside:habit"
    if context.get("aside") in ("habit", "taste") and re.fullmatch(r"为(?:什么|啥)(?:喜欢|这么喜欢)(?:呢)?[?。! ]*", q):
        return "aside:tiny_why"
    if re.search(r"你是(?:个)?什么类型的(?:人|女孩子?|站宠)", q):
        return "aside:attitude"
    if re.search(r"你.{0,6}(?:解答|回答).{0,6}问题|能问你什么|可以问什么|what can i ask", q):
        return "aside:can"
    if re.search(r"你.{0,4}自己的喜好|你有喜好吗", q):
        return "aside:taste"
    if re.search(r"do you like romantic comedies|你喜欢恋爱喜剧吗", q):
        return "aside:my_anime"
    if re.search(r"我不想聊(?:这些|这个|那个)了|i don.t want to talk about (?:it|this)", q):
        return "aside:pause"
    if re.search(r"我失恋了|我被甩了|我遇到(?:点|一点|了|大|些){0,3}麻烦|broke up with me", q):
        return "aside:listening"
    if re.search(r"你(?:知道|能猜|能认出).{0,4}我(?:叫什么|是谁|的身份)|do you know (?:my name|who i am)", q):
        return "talk:guest"
    if re.search(r"你猜(?:猜)?我(?:刚才|刚刚|现在)?在(?:做什么|干嘛|干什么)|guess what i(?:.m| am| was) doing", q):
        return "talk:guest"
    if re.search(r"(?:你|惠).{0,6}(?:喜欢的颜色|喜欢什么颜色|最爱什么颜色|什么颜色最好看)|your favou?rite colou?r", q):
        return "aside:fav_color"
    if re.search(r"我(?:就是|真是|真像|好像|感觉自己是|觉得自己是).{0,3}(?:笨蛋|废物|傻子|蠢货|垃圾)|(?:觉得自己|感觉自己|我)(?:好|很|真的|太){0,3}没用|i.m (?:such )?(?:an? )?(?:idiot|failure|loser)|i feel (?:so )?useless", q):
        return "aside:self_blame"
    if re.search(r"(?:他|小云雀|站主|作者|周恩泽)(?:现在|今日|今天|此刻|这会儿|刚才|刚刚)?(?:在干嘛|人在哪|在哪儿呢|在做什么呢|正在干|在忙啥)|what.s (?:he|enze) doing (?:now|right now)", q):
        return "unknown"
    if re.search(r"吉祥物|代言人|站宠.{0,5}代表|代表他发言", q):
        return "aside:mascot"
    if re.search(r"私下吐槽|后悔|遗憾|心里怎么想|内心真实|gossip|regret|how did he feel|(?:西浦|杜克|留学|上学|读书).*累不累", q):
        return "aside:offstage" if re.search(r"西浦|杜克|留学|上学|读书|xjtlu|duke|university", q) else "unknown"
    q = focus_question(q)
    if re.fullmatch(r"(?:(?:惠惠?|megumi)[ ,，]*)?(?:hi|hello|hey|how are you|你好[啊呀哇]?|嗨|哈[啰罗喽]|早[啊呀]|早上好|中午好|下午好|晚上好|(?:你还?|还)?在(?:吗|不在)|惠|惠惠|你好惠|初次见面[啊呀]?[ ,]*惠?|(?:hello|hi|hey)[, ]+megumi)[ ,，。！？!?.~～]*", q):
        if context.get("aside") and re.search("在吗|在不在", q):
            return "aside:here"
        return "hi"
    if context.get("aside") and re.fullmatch(r"(?:好[呀的哒]?|好吧|ok)[ !！。~～.]*", q):
        if context["aside"] == "missed_again":
            return "aside:two_keys"
        return "aside:ack"
    if re.fullmatch(r"(?:好[呀的哒]?|谢谢(?:你|惠惠?)?|多谢|thanks(?:,? megumi)?|thank you|ok)[ !！。~～.]*", q):
        return "thanks"
    if re.fullmatch(r"(?:(?:好[啦吧了的]?|我困了|我去睡了|我要睡了)[ ,]*)?(?:晚安|再见|拜拜|先溜了|先走了|睡觉去[咯了]?|good ?night|bye)[, ]*(?:惠惠?|megumi)?[ !！。~～.]*", q):
        return "goodnight"
    previous = context["topic"]
    here = PAGES.get(page, "home")
    moved = context["page"] != page
    target = here if moved or re.search(PAGE, q) or not previous else previous
    slug = target.split(".")[0]
    if moved:
        for field in ("track", "aside", "detail", "last"):
            context.pop(field, None)
    if re.fullmatch(r"讲讲这一页|explain this page|讲讲这页|what am i looking at[?]?", q):
        return here
    if slug in PROJECTS:
        for i, pair in enumerate(QUESTIONS[slug], 2):
            if q.strip(" ?？。!") in [s.lower().strip(" ?？。!") for s in pair]:
                return part(slug, i)
    if context.get("preference") == "chat" and re.search(
            r"(?:给我|请|帮我|现在可以|还是|那就|来|想听|想看).{0,4}(?:推荐|挑|选|介绍|看看作品)|推荐|(?:想看|带我看).{0,5}(?:作品|项目)|"
            r"\b(?:recommend|suggest|show me|pick (?:a|some))\b", q) and not re.search(r"别|不想|不要|不用|don.t|stop", q):
        context.pop("preference", None)
    specific = specific_intent(q, target, context)
    # A snowman dancing in a what-if is not a command for Megumi to dance.
    # Previously offered story choices and replies retain their own priority.
    if specific in ("aside:groove", "aside:hop", "aside:wave", "aside:nap", "aside:peek", "aside:escape"):
        if smalltalk.other_subject(q) and (imagined := smalltalk.detour(q, context)):
            return "talk:" + imagined
    if specific:
        return specific
    if (smalltalk.HYPOTHETICAL.search(q) or smalltalk.CHOICE.search(q)) and not (
            topic_matches(q) or any(re.search(p, q) for p in PROJECT_NAMES.values())):
        detour = smalltalk.detour(q, context)
        if detour:
            return "talk:" + detour
    if (context.get("aside") in LISTENING | {"celebrate", "good_news", "shared_joy", "nudge", "nervous"} and not re.search(
            r"[?？]|怎么|哪里|为什么|什么|帮我|想听|想看|推荐|带我|唱片|简历|站主|小云雀|网站|项目|作品|"
            r"你|惠|^他|请问|联系|留言|记录空间|打开|看看|在读|毕业|(?:给我|来)(?:挑|选|一)?首歌|"
            r"\b(?:what|where|why|can you|megumi|enze|resume|project|site|contact|he|his)\b", q)):
        if context["aside"] == "celebrate":
            return "aside:shared_joy"
        return "aside:listening" if context["aside"] != "listening" else "aside:ack"
    if re.search(r"只看一|代表作|最能代表|最有他的感觉|最推荐|pick (?:just )?one|most representative|only one project|(?:project|work) best represents (?:him|enze)", q) and not topic_matches(q):
        return "signature"
    if re.search(r"(?:独立|一个人|个人完成).{0,8}(?:项目|作品)|哪些.{0,8}(?:独立完成|一个人做)|solo (?:work|projects?)|projects?.{0,12}alone", q):
        return "solo"
    if re.search(r"他们.{0,5}区别|这两|对比一下|比一比|有什么不同|compare (?:them|the two)|difference between them", q) and len(context["choices"]) == 2:
        return "compare"
    if re.search(ROLE, q):
        named = next((k for k, pattern in PROJECT_NAMES.items() if re.search(pattern, q)), None)
        if named or slug in PROJECTS:
            return "credit:" + (named or slug)
    if re.search(r"你是[谁惠]|你叫|你能做|你会什么|惠是|站宠|试镜间|你能干|你是什么角色|介绍.{0,4}你自己|介绍下自己|介绍一下自己|你和.{0,6}关系|who are you|your name|what can you do|mascot|who is megumi|introduce yourself", q):
        return "hui"
    if re.search(r"怎么联系|联系(?:他|作者|方式|站长|小云雀)|邮箱|微信|(?<!打)电话|手机号|github|contact|e-?mail|wechat|phone number", q):
        return "contact"
    if re.search(r"记录空间|留言|写信|哪里.{0,3}记录|journal|leave (?:him |a )?(?:a )?(?:message|note)|guestbook", q):
        return "notes"
    if re.search(r"\b(?:motivat(?:ed|ion)|inspir(?:ed|ation)|prompted|purpose of|point of|idea (?:for|behind)|reason for)\b.{0,38}\b(?:website|site|homepage|personal page)\b|"
                 r"website express|(?:为什么|怎么想|为啥|意义|图啥|折腾|初衷|缘由|起因|原因|动机|目的|几版|那么多版|这么多版|为[了什]).{0,20}(?:网站|个人站|主页|建站|网页|版本|一版)|"
                 r"(?:网站|个人站|主页|建站|写在页边|网页).{0,15}(?:初衷|原因|目的|缘起|动机|为什么|干嘛|意义|诞生|表达什么)|why.{0,32}(?:site|page|redesign)|why build|in the margins", q):
        return "why"
    if re.search(r"求学|学校|大学|专业|学历|硕士|研究生|本科|杜克|西浦|利物浦|读书|在哪(?:里)?(?:读|上学)|什么时候毕业|哪年毕业|在读|education|college|university|where .*stud|he stud|degree|graduat|major|duke|xjtlu", q):
        return "study"
    if re.search(r"技术栈|会哪些|技能|工具有哪些|会用什么|编程语言|用什么技术|擅长什么|会什么技术|skills|tech stack|tools does he|programming languages|what is he good at", q):
        return "skills"
    if re.search(r"简历|打印|履历|résumé|resume|\bcv\b|\bpdf\b", q):
        return "cv"
    if not OWNER.search(q) and re.search(r"你(?:觉得|相信|认为).{1,10}(?:有梦想|会做梦|失眠|孤单|难过)吗", q):
        return "talk:" + (smalltalk.detour(q, context) or "banter")
    if re.search(r"目标|梦想|想做.{0,9}角色|想做什么|想要.{0,9}角色|听懂.{0,6}角色|懂他的.{0,5}形象|希望做|goal|ambition|(?:his|enze.s) dream|wants? to build", q):
        return "goal"
    if re.search(r"\b(?:his|enze['’]s) (?:personal )?interests\b|\bwhat (?:is he|does he get) (?:into|interested in)[?.! ]*$", q):
        return "favorites"
    if re.search(r"他的日常|他平常|日常生活|生活里|他平日|what does he do for fun", q) and not re.search(GO, q):
        return "bio"
    if re.search(r"网名|真名|小云雀(?:ky)?是谁|周恩泽是谁|他是谁|他本人|介绍(?:一下|下)?[他周作小站]|介绍.{0,4}这个人|站[长主]是谁|作者是谁|谁.{0,5}(?:站长|站主|小云雀)|自我介绍|日常里的我|他平时.{0,4}(?:干什么|做什么)|who is (?:he|enze|the author|the owner)|tell me about (?:him|enze)|nickname|who (?:made|built|created) this|free time", q):
        return "bio"
    if re.search(r"在哪.{0,3}听|去.{0,3}听|想听歌|播放器|听歌页|听首|放首|背景音乐|选曲|音量|换歌|进度条|play (?:the |some |a )?(?:music|song|track)|player|playlist|volume|listen here", q):
        return "sound"
    if re.search(r"推荐.*(?:两件|几件|几个)作品|suggest two projects", q) and not topic_matches(q):
        return "recommend"
    if re.search(r"第[一二三123]章", q) and target.split(".")[0] in PROJECTS:
        return part(target, ordinal(q)+1)
    if re.search(r"下一[页章]|下一段|接着讲|继续讲|接下来呢|再详细|next chapter|next page|tell me more|go on", q):
        return next_page(target)
    choice = ordinal(q)
    if choice is not None and context["choices"] and not re.search(r"第[一二三123]页", q):
        if choice >= len(context["choices"]):
            return "unknown"
        return context["choices"][choice]
    # A bare reference needs an actual pair. Matching “第二个” against a
    # project description after Clear incorrectly revives an unrelated topic.
    if BARE_REFERENCE.fullmatch(q):
        pair = context["choices"]
        if len(pair) == 2 and re.search(r"另|\bother\b", q):
            return pair[0] if slug == pair[1].split(".")[0] else pair[1]
        return "unknown"
    if re.search(r"what else does he play", q):
        return "games"
    if re.search(NEXT, q) and not re.search(r"还有什么(?:项目|喜欢|作品|爱好)", q):
        return "next"
    # Explicit subjects beat the last recommendation and the surrounding page.
    if re.search(r"(?:他写过|他的毕业|他的毕设|毕业设计).{0,5}论文|his (?:senior |graduation )?thesis", q):
        return "character"
    if re.search(r"文章.{0,15}(?:听|声音|说话)|听.{0,10}(?:学术|文章)|hear.{0,30}article", q):
        return "dialogue"
    for slug, pattern in PROJECT_NAMES.items():
        if re.search(pattern, q):
            return part(slug, choose_chapter(slug, q))
    if target.split(".")[0] in PROJECTS:
        slug = target.split(".")[0]
        if re.search(PAGE, q) or re.search(r"^(?:它|那它|这个|那这个|刚才|刚刚|这件|这个项目|这项|it\b|what about it|how did he do it)", q) or (
                re.search(DETAIL + "|" + RESULT, q) and not re.search(GO, q)) or any(
                    q.strip(" ?？。!") == text.lower().strip(" ?？。!") for pair in QUESTIONS[slug] for text in pair):
            return part(slug, choose_chapter(slug, q, current_part(target)))
    if re.search(PAGE, q):
        return here
    if re.search(r"首页|唱片封面|第一次来|(?:介绍|逛|讲讲|看看|了解).{0,6}(?:网站|主页|个人站|这个站)|(?:这个站|网站).{0,5}(?:有什么|干嘛的|是什么|怎么逛)|home page|record cover|about this (?:web)?site", q):
        return "home"
    if re.search(r"他.{0,5}玩什么", q):
        return "games"
    if re.search(r"他(?:都)?(?:喜欢|爱)玩什么|他玩什么|games does he play", q):
        return "games"
    if re.search(r"他(?:都)?(?:喜欢|爱)听什么|曲风|music does he like", q):
        return "music"
    interests = topic_matches(q)
    # Don’t answer an unfamiliar question about Megumi with Enze’s interests.
    if (not interests and not re.search(r"他|站主|作者|小云雀|周恩泽|enze|\bhim\b|\bhis\b|网站|项目|作品|site|project", q)
            and re.search(r"^(?:惠[, ]*)?(?:那|所以|如果|要是|假如)?你(?:自己|本人|的|今天|平时|小时候|有没有|会不会|喜欢|想不想|觉得|是不是|愿不愿意|最)|"
                          r"^(?:what.s your |do you (?:ever |have |like )|are you |would you )", q)):
        return "talk:" + (smalltalk.detour(q, context) or "unknown_me")
    if re.search(r"绘画工具|插画工具|画图工具|绘图工具", q):
        return "workbench"
    if re.search(r"做过游戏|开发过游戏|他做的游戏|他做过的游戏|做了什么游戏|did he make a game|game (?:he|enze) (?:made|built)", q):
        return "recommend" if re.search(GO, q) else "storm"
    if interests and (re.search(GO, q) and not re.search(r"他.{0,10}" + "(?:" + PREFERENCE + ")", q) or re.search(PROJECT, q)):
        return "recommend"
    if re.search(PREFERENCE, q) or interests:
        if "music" in interests:
            return "music"
        if "games" in interests:
            return "games"
        if "anime" in interests:
            return "anime"
        if re.search(PREFERENCE, q):
            if not OWNER.search(q) and re.search(r"(?:你|惠).{0,12}(?:喜欢|喜欢的|爱吃|爱去)|do you (?:like|love)", q):
                return "talk:" + (smalltalk.detour(q, context) or "unknown_me")
            return "favorites"
        return "recommend"
    if re.search(r"推荐|换个方向|随便看看|感兴趣|recommend|suggest|surprise me", q):
        return "recommend"
    if re.search(r"有哪些项目|作品(?:选集|目录|列表)|哪些作品|打开作品|有什么作品|做过什么|看作品|(?:想看|介绍|讲讲|了解|看看).{0,8}(?:作品|项目)|portfolio|what projects|his projects|(?:all|to) (?:his )?work", q):
        return "work"
    if re.fullmatch(r"(?:具体呢|展开说说|再说说|为什么呢?|再讲讲|详情|more details?|why)[？?。. ]*", q) and previous:
        if context.get("aside") in ("lost", "unknown_me", "missed_again", "mistake"):
            return "aside:mistake"
        return next_page(target)
    if (re.match(r"^(?:我(?:其实|就是|还|昨天|今天|最近|刚|这会儿|在|去|感觉|打算|现在)|今天我|i (?:just|went|have been|feel|was) )", q)
            and not re.search(r"[?？]|他|小云雀|站主|你|网站|作品|项目|怎么|什么|哪里|为何|谁|为什么|怎么办|[吗呢]|"
                              r"\b(?:he|enze|site|you|why|how|what)\b", q)):
        return "aside:listening"
    if (context.get("aside") == "lost" and not OWNER.search(q)) or re.search(r"暗号|黑话|谜语|secret code", q):
        return "aside:lost"
    detour = smalltalk.detour(q, context)
    if detour:
        return "talk:" + detour
    if ((re.search(r"你|惠|\b(?:you|your|megumi)\b", q) or context.get("aside"))
            and not re.search(r"他|小云雀|站主|站长|作者|周恩泽|作品|项目|网站|简历|网页|\b(?:he|him|his|enze|website|projects?)\b", q)):
        return "talk:" + smalltalk.fallback(context)
    if search is not None and len(q) >= 3:
        ranked = search.rank(q)
        key, score = ranked[0]
        if voice and score >= .58 and len(q) <= 150:
            options = [k for k, _ in ranked[:4]]
            if target != "home" and target not in options:
                options.append(target)
            picked = voice.pick(q, options, bool(re.search("[a-zA-Z]", q)) and not re.search("[一-鿿]", q))
            if picked == "unknown":
                return "unknown"
            if picked in options and dict(ranked).get(picked, 0) >= .54:
                return "semantic:" + picked
            # An explicit rejection wins. A timeout or exhausted budget leaves
            # the original, local confidence check available.
            if picked:
                return "unknown"
        if score >= .72 or (score >= .62 and score - ranked[1][1] > .052):
            return "semantic:" + key
    if not (OWNER.search(q) or smalltalk.SITE.search(q) or smalltalk.TASK.search(q)):
        return "talk:" + smalltalk.fallback(context)
    return "unknown"



def followups(key, en, detail=""):
    slug = key.split(".")[0]
    if slug not in PROJECTS:
        pairs = SUGGESTIONS.get(key, SUGGESTIONS["work"])
        if key == "why":
            pairs = [PORTRAIT[k].ask for k in ("expression", "vinyl", "editions") if k != detail]
        if key == "study":
            pairs = [PORTRAIT[k].ask for k in ("undergrad", "grad", "progress") if k != detail]
        if key == "home":
            pairs = [("讲讲他本人", "Who is Enze?"), ("推荐两件作品", "Suggest two projects"), ("你喜欢什么？", "What do you like?")]
    else:
        pairs = [pair for index, pair in enumerate(QUESTIONS[slug], 2) if index != current_part(key)]
        details = [(k, f) for k, f in EXHIBITS.items() if f.target.split(".")[0] == slug and k != detail
                   and (detail or f.target not in (key, slug))]
        if details:
            details.sort(key=lambda pair: pair[1].target != key)
            pairs = pairs[:1] + [details[0][1].ask] + pairs[1:]
        if len(pairs) < 3:
            pairs.append(("换一个作品", "Another project"))
    return [p[en] for p in pairs]


def theme_for(key):
    if key in ("games", "anime", "music"):
        return key
    slug = key.split(".")[0]
    return {"character": "audio", "dialogue": "audio", "surf": "audio", "sound": "music",
            "storm": "games", "gametrace": "games", "panelroam": "anime",
            "workbench": "art", "skylark": "design", "bio": "person", "why": "person",
            "study": "person", "favorites": "person", "goal": "person"}.get(slug, "all")


LABELS = {"games": ("游戏", "games"), "music": ("音乐", "music"), "audio": ("声音", "audio"),
          "anime": ("动漫", "anime"), "testing": ("测试", "testing"), "research": ("研究", "research"),
          "art": ("画画", "art"), "design": ("设计", "design"), "ai": ("AI", "AI"),
          "person": ("小云雀本人", "Enze himself"), "all": ("其他方向", "something different")}
EXCLUDE = {
    "games": ("storm", "gametrace"), "audio": ("character", "surf", "dialogue"),
    "anime": ("panelroam", "workbench"), "art": ("workbench",), "design": ("skylark",),
    "music": ("music", "sound"), "testing": ("gametrace",), "research": ("surf", "dialogue"),
    "ai": ("character", "workbench", "dialogue", "surf"),
}


def recommend(q, state, en, keep):
    topics = topic_matches(q)
    denied = topic_matches(q, True)
    avoid = [k for k in dict.fromkeys(state.get("avoid", []) + denied) if k not in topics][-6:]
    state["avoid"] = avoid
    interests = topics[:2] or [k for k in state["interests"] if k not in avoid] or [theme_for(state["topic"])]
    interests = [k for k in interests if k not in avoid] or ["all"]
    if not keep and not topics and state["interests"] == [] and not state["topic"]:
        interests = ["all"]
    if "music" in interests and re.search(PROJECT, q) and "games" not in interests:
        interests = ["audio" if k == "music" else k for k in interests]
    if not keep and re.search(r"换个方向|different direction", q):
        interests = ["all"]
    excluded = {slug for key in avoid for slug in EXCLUDE.get(key, ())}
    pool = [k for k in ordered_pool(interests) if k.split(".")[0] not in excluded]
    seen = state["seen"] if keep or state["interests"] == interests else []
    remaining = [k for k in pool if k not in seen]
    if not remaining:
        # After exhausting one theme, stay transparent about broadening the selection.
        remaining = [k for k in INTERESTS["all"] if k not in seen and k not in excluded]
        interests = ["all"]
        intro = localized(en, "刚才那一类看完了。", "That was the last of that set.")
    else:
        intro = ""
    choices = (remaining or pool or ["why", "favorites"])[:2]
    if re.search(r"只(?:看|要|选|推荐|挑)一|就一|(?:推荐|挑|想看)(?:给?我)?一[个款件项部]|only one|just one", q):
        choices = choices[:1]
    if not remaining:
        seen = []
    state.update(topic=choices[0], choices=choices, interests=interests, seen=(seen + choices)[-10:])
    if topics:
        state["likes"] = topics[:2]
    elif denied:
        state["likes"] = [k for k in state.get("likes", []) if k not in denied]
    if denied:
        name = LABELS[denied[0]][en]
        intro = localized(en, f"好，{name}先划掉。", f"Okay, we’ll skip {name}.")
    elif set(interests) == {"audio", "games"}:
        intro = localized(en, "游戏和声音？这两件正好能接上。", "Games and sound? I have a pair for you.")
    elif interests == ["audio"] and not keep:
        intro = localized(en, "问到我偏心的地方了。", "Now you’re speaking my language.")
    if en:
        lines = [f"{CARDS[k].title[1]} — {BLURBS[k][1]}." for k in choices]
    else:
        lines = [f"《{CARDS[k].title[0]}》，{BLURBS[k][0]}。" for k in choices]
    if len(lines) == 2:
        answer = ((intro + " " if intro else "") + "Try " + lines[0] + "\nThen " + lines[1] if en
                  else intro + ("换到" if keep else "先翻") + lines[0] + "\n再看" + lines[1])
        nexts = ["First one", "Second one", "Why these?", "Another pair"] if en else ["第一个呢？", "第二个呢？", "为什么选这俩？", "换一组"]
    else:
        answer = (("Try " if en else "我挑") if not keep else ("One more to try — " if en else "还有一件，")) + lines[0]
        nexts = ["Tell me about the first", "A different direction"] if en else ["讲讲第一个", "换个方向"]
    return answer, choices, nexts


# Process order, measurements, quotes and attribution must survive the answer.
# Keep technical chapters verbatim. Only rewrite the short readings below.
REQUIRED = {
    "why": (r"(?=.*(?:小云雀|他))(?=.*(?:表达|不为人知|分享|展现|呈现))", r"(?=.*\b(?:he|enze)\b)(?=.*(?:express|share|side of|reveal|show))"),
    "character": (r"(?=.*Unity)(?=.*(?:虚拟人|角色))(?=.*(?:笑|表情).*(?:声音|语音|口型|开口))", r"(?=.*Unity)(?=.*avatar)(?=.*(?:expression|smile|react).*(?:speech|voice|lips|audio))"),
    "workbench": (r"(?=.*CelFrame)(?=.*(?:设置|参数))(?=.*(?:图|画|试稿))", r"(?=.*CelFrame)(?=.*settings)(?=.*(?:image|study|sketch|art))"),
    "dialogue": (r"(?=.*(?:文章|论文))(?=.*(?:对谈|对话|说话人))(?=.*(?:语音|声音))", r"(?=.*(?:article|paper))(?=.*(?:conversation|speaker|dialogue))(?=.*voice)"),
    "skylark": (r"(?=.*DeepSeek Harness)(?=.*(?:壁纸|背景))(?=.*(?:字|阅读))", r"(?=.*DeepSeek Harness)(?=.*(?:wallpaper|background))(?=.*(?:text|read))"),
}


class Guide:
    def __init__(self, search=None, voice=None):
        self.search = search
        self.voice = voice

    def ask(self, question, page="home", en=False, context=None):
        q = boundaries.normalize(question.strip())
        q = re.sub(r"(?<!干)[呀啦啊哇嘛哟呗]+(?=[?!.。~ ]*$)", "", q)
        q = re.sub(r"\s+", " ", q)
        state = clean_context(context)
        if page not in ALLOWED:
            page = "home"
        try:
            topic = classify(q, page, state, self.search, self.voice)
        except (OSError, ValueError, RuntimeError):
            topic = classify(q, page, state, None)
        if state.get("preference") == "chat" and topic in ("recommend", "next"):
            topic = "aside:chat"
        blocked = state.pop("boundary", "")
        state.pop("detour", None)
        # A visitor can interrupt a tour without losing the pair of projects
        # or song they selected. Neither branch gains access to a writer.
        if topic.startswith(("boundary:", "talk:")):
            kind, name = topic.split(":", 1)
            mode = "curated"
            if kind == "boundary":
                state["boundary"] = name
                repeat = blocked == name and name in ("identity", "access", "rewrite", "personal", "companion",
                                                      "adult", "abuse", "hurt", "harm")
                answer = boundaries.REPLIES["repeat" if repeat else name][en]
            else:
                state["detour"] = name
                answer = smalltalk.local_line(name, q, en)
                if self.voice and smalltalk.can_play(q, name):
                    try:
                        take = self.voice.improvise(q, en)
                        if valid_form(take, en) and smalltalk.playful_answer(take, q, en):
                            answer, mode = take, "generated"
                    except (ValueError, OSError, RuntimeError):
                        pass
            state.pop("player", None)
            if state["page"] != page:
                for field in ("aside", "detail", "last", "track"):
                    state.pop(field, None)
                state.update(page=page, topic=PAGES.get(page, "home"), choices=[])
            return {"text": answer, "links": [], "questions": [], "cue": "",
                    "context": clean_context(state), "mode": mode, "topic": topic}
        old = state["topic"]
        last = state.pop("last", "")
        previous = state.pop("aside", "")
        state.pop("detail", None)
        if not topic.startswith("listen:"):
            state.pop("track", None)
        state["page"] = page
        mode = "semantic" if topic.startswith("semantic:") else "curated"
        topic = topic.removeprefix("semantic:")
        cue = "peek"

        creative = ""
        if topic.startswith("aside:"):
            name = topic.split(":")[1]
            recap = name == "recap"
            if recap:
                name = state["last_social"]
            if not recap and name == previous and name in SECOND_TAKE:
                name = SECOND_TAKE[name]
                topic = "aside:" + name
            line = ASIDES[name]
            answer, links, cue = line.text[en], list(line.links), line.cue
            if name == "owner_intro" and previous in ("relationship", "owner_name"):
                answer = OWNER_FOLLOW[en]
            if name == "no_pitch":
                state["preference"] = "chat"
            state["aside"] = previous if previous and name in BACKCHANNELS else name
            if name in THREAD_BY_BEAT:
                state["last_social"] = name
            if name == "deal" and not recap:
                state["outro"] = "deal"
            elif name in ("skip", "skip_again", "finish"):
                state.pop("outro", None)
            creative = name
            if name in ("bored", "fire", "quiet", "options", "my_game", "first_stop"):
                state.update(topic="storm.2", choices=[], interests=["games"])
            elif name == "mood_playing":
                player = state["player"]
                track = LIBRARIES[player[0].lower()][int(player[1])-1]
                answer = answer.format(track=track.title[en])
                state.update(topic="hui", choices=[])
            elif name in ("opinion", "opinion_reason"):
                state.update(topic="character", choices=[])
            elif name == "opinion_words":
                state.update(topic="why", choices=[])
            elif name in ("his_mood", "his_fault", "owner_intro", "owner_name", "relationship", "site_credit", "owner_sources", "owner_care"):
                state.update(topic="bio", choices=[])
            elif name in ("owner_story", "owner_voice"):
                state.update(topic="why" if name == "owner_story" else "goal", choices=[])
            elif name in ("opinion_more", "impression"):
                state.update(topic="favorites", choices=[])
            elif name not in BACKCHANNELS and name not in ("wave", "hop", "groove", "nap", "peek"):
                state.update(topic="hui", choices=[])
            suggestions = [] if name in NO_PROMPTS else [p[en] for p in line.prompts]
            if recap:
                answer, links, cue, creative = THREADS[THREAD_BY_BEAT[name]][1][en], [], "", ""
        elif topic.startswith("listen:"):
            intent = topic[7:]
            answer, links, suggestions = listen(intent, state, en)
            if intent.startswith("pick@") and re.search(r"累|发呆|下班|tired|long day", q):
                answer = localized(en, "那就先歇一会儿。", "Take a minute. ") + answer
            state.update(topic="sound", choices=[], interests=["music"])
            cue = "groove"
            topic = "listen"
        elif topic.startswith("fact:"):
            key = topic[5:]
            fact = FACTS[key]
            topic = fact.target
            slug = topic.split(".")[0]
            answer = fact.text[en]
            links = MORE.get(key, [topic])
            if key in ("progress", "summer", "unlike", "favorites_map"):
                state.update(choices=links if key != "unlike" else [],
                             interests=["games","anime"] if key == "favorites_map" else ["audio"])
            elif slug not in [x.split(".")[0] for x in state["choices"]]:
                state.update(choices=[], interests=[theme_for(topic)])
            state.update(topic=topic, detail=key)
            creative = key
            cue = CARDS[topic].cue
            suggestions = followups(topic, en, key)
            if key in ("progress", "summer", "favorites_map"):
                suggestions = (["First one", "Second one", "How do they differ?"] if en
                               else ["第一个呢？", "第二个呢？", "这两个有什么区别？"])
            elif key in ("first_site", "editions", "starfield", "old_home"):
                suggestions = [PORTRAIT[name].ask[en] for name in ("first_site","starfield","old_home","vinyl") if name != key][:3]
        elif topic.startswith(("plain:", "reason:")) or topic == "favorite":
            if topic == "favorite":
                # Keep ordinals stable even if Megumi prefers the second item.
                priority = ("character", "surf", "dialogue", "workbench", "storm", "sound")
                key = next((k for k in priority if k in state["choices"]), state["choices"][0])
            else:
                key = topic.split(":")[1]
            slug = key.split(".")[0]
            if topic.startswith("plain:"):
                answer = PLAIN[slug][en]
                state["last"] = "plain"
                creative = "simple_" + slug
            else:
                title = CARDS[key].title[en]
                answer = localized(en, f"我偏心《{title}》。", f"My pick is {title}. ") + PICKS[slug][en]
                state["last"] = "reason"
                creative = "reason_" + slug
            links = [key]
            state.update(topic=key)
            cue = CARDS[key].cue
            suggestions = followups(key, en)
        elif topic == "recall":
            names = [LABELS[k][en] for k in state.get("likes", [])]
            if names:
                answer = localized(en, "刚才你提到了" + "和".join(names) + "。趁这页没合上，我还记得。",
                                   "You mentioned " + " and ".join(names) + ". I can keep track while this page is open.")
            else:
                answer = localized(en, "我还没听你说起喜欢什么。要不要从游戏、声音和画画里挑一样？",
                                   "I haven’t caught a preference yet. Games, audio or art?")
            links = []
            suggestions = followups("work", en)
        elif topic == "overlap":
            answer = localized(en, "两个都想要，我选 Persona Storm。小云雀跟队友一起做了这款游戏，他负责的是事件逻辑和界面。你要是更好奇声音怎么驱动角色，我还想给你看他的虚拟人毕设。",
                               "For both, I’d choose Persona Storm. Enze handled events and UI for his game jam team. For a closer look at how speech drives a character, I’d also show you his avatar thesis.")
            state.update(topic="storm", choices=["storm"], interests=["games", "audio"], likes=["games", "audio"])
            links, suggestions, cue = ["storm"], followups("storm", en), "groove"
        elif topic == "allworks":
            names = [name[en] for name in PROJECTS.values()]
            answer = localized(en, "八件，照目录念给你听。" + "、".join(names) + "。",
                               "Eight in all. " + ", ".join(names) + ".")
            links, suggestions = ["work"], followups("work", en)
            state.update(topic="work", choices=[])
        elif topic.startswith("credit:"):
            slug = topic.split(":")[1]
            answer, links = CREDITS[slug][en], [slug]
            if re.search(SOLO, q) and slug not in ("storm", "panelroam", "surf", "gametrace", "dialogue", "workbench"):
                answer = localized(en, "是不是一个人包办的，公开页没写明。可以确认的是，", "I can’t confirm that he did it all alone. ") + answer
            suggestions = followups(slug, en)
            state.update(topic=slug,interests=[theme_for(slug)])
            cue = "walk"
        elif topic == "solo":
            answer = localized(en,
                "他在虚拟人毕设里做了表情控制和语音交互。CelFrame 里，他提出试稿对照的要求，AI 来实现。两件事里他负责的部分挺不一样。",
                "He handled expressions and voice interaction in his avatar thesis. For CelFrame he designed the comparison and AI built the tool.")
            links = ["character", "workbench"]
            state.update(topic="character",choices=links,interests=["ai"],seen=links)
            suggestions = ["First one", "Second one"] if en else ["第一个呢？", "第二个呢？"]
            cue = "walk"
        elif topic == "signature":
            answer = localized(en,
                "只挑一件的话，我选虚拟人毕设。小云雀在自述里说过，想让喜欢的角色听懂自己、用合适的声音回应。这个原型里，连开口前等声音的几秒钟，他都想留给一个表情。",
                "My pick is the avatar. Enze wants a character who listens and replies in just the right voice. In his thesis, even the pause before speech becomes a chance for the character to smile.")
            links = ["character", "goal"]
            state.update(topic="character", choices=[], interests=["audio"], seen=["character"])
            creative = "signature"
            suggestions = followups("character", en)
            cue = "wave"
        elif topic == "compare":
            links = state["choices"]
            state.update(last="compare", topic=links[0])
            answer = contrast(links, BLURBS, en)
            if {x.split(".")[0] for x in links} == {"character", "storm"}:
                creative = "game_voice"
            suggestions = ["First one", "Second one", "Which one would you pick?"] if en else ["第一个呢？", "第二个呢？", "你选哪个？"]
        elif topic in ("private", "unknown"):
            answer = (REFUSAL if topic == "private" else UNKNOWN)[en]
            if topic == "unknown" and (ordinal(q) is not None or BARE_REFERENCE.fullmatch(q)):
                answer = localized(en, "我没找到你指的那一项。把名字告诉我，或者我先挑两件给你看？",
                                   "I’m missing the item you mean. Tell me its name, or I can pick two to start with.")
            elif topic == "private" and last == topic:
                answer = localized(en, "我看不到这些内容，也不会拿猜的当原文。", "I can’t read those pages, and I won’t make up what they say.")
            elif topic == "unknown" and smalltalk.TASK.search(q):
                answer = localized(en, "这道题我就不代写啦。我能讲的是站里这些作品具体怎么做的。", "I’ll pass on writing that for you. I can talk about how the projects here work.")
            elif topic == "unknown" and re.search(r"生日|年龄|几岁|birthday|how old", q):
                answer = localized(en, "他没在这里写生日。我知道他哪年入学、哪年毕业，可不能拿那几行年份倒推出一个生日来。",
                                   "He hasn’t put a birthday here. I know the dates on his education page, but I won’t work backwards from them to guess his age.")
            elif topic == "unknown" and re.search(r"住址|家庭|住哪|电话|女朋友|男朋友|工资|收入|恋人|对象|性取向|单身|salary|where .*live|girlfriend|boyfriend|home address", q):
                answer = boundaries.REPLIES["personal"][en]
            elif topic == "unknown" and re.search(r"猜|编一个|guess|make it up", q):
                answer = localized(en, "猜我可以。拿小云雀的事编故事，万一有人当真了呢？", "You can make guesses about me. I won’t invent stories about Enze that someone might take for fact.")
            elif topic == "unknown" and re.search(r"这会儿|此刻|在干嘛|在做什么呢|在忙啥|right now|(?:he|enze) doing now", q):
                answer = localized(en, "我住在唱片封面上，看不见小云雀此刻在干什么。要说他平时喜欢什么，倒是有三页收藏可以看。", "I live on the sleeve. I can’t see what Enze is doing right now. His three pages of favorites do give you a feel for his everyday interests.")
            elif topic == "unknown" and last == topic:
                answer = localized(en, "这部分我得留给他自己讲。你要是好奇，我倒能说说他写自述时用了哪个有趣的词。",
                                   "I’ll leave that to him. I can tell you about a word in his introduction that made me smile.")
            state["last"] = topic
            links, suggestions = [], []
            cue = ""
        elif topic in ("hi", "thanks", "goodnight"):
            answer = {
                "hi": ("嗨，我是惠。封面上那个也是我，你跟这边打招呼就行。",
                       "Hi, I’m Megumi. Yep, that’s me on the cover too. One hello counts for both."),
                "thanks": ("不客气。你慢慢逛，要找下一页的时候再叫我。", "Anytime. Enjoy the site. I’ll be here if you want another page."),
                "goodnight": ("那我也小睡一会儿。下次再一起翻唱片吧。", "Time for a little nap. See you by the record next time."),
            }[topic][en]
            if topic == "hi":
                if last == "hi":
                    answer = localized(en, "还在呢。再挥一回手，别把我和封面上的我数成两个人啦。",
                                       "Still here. One more wave, so long as you don’t count me and the cover twice.")
                else:
                    state["last"] = "hi"
            suggestions = followups(old or "home", en)
            if topic == "hi":
                suggestions = (["Tell me about yourself", "What do you think of Enze?", "Pick a song for me"] if en
                               else ["聊聊你自己", "你怎么看小云雀？", "给我挑首歌"])
            if topic == "thanks" and previous:
                state["aside"] = previous
                answer = localized(en, "嗯哼，不客气。", "Anytime.")
                suggestions = []
            links = []
            cue = "nap" if topic == "goodnight" else "wave"
            if topic == "goodnight" or topic == "thanks" and previous in LISTENING | {"enough", "rest", "pause", "quiet_music"}:
                suggestions = []
                if topic == "thanks":
                    cue = ""
        elif topic in ("recommend", "next"):
            answer, links, suggestions = recommend(focus_question(q), state, en, topic == "next")
            state["last"] = "recommend"
            cue = CARDS[links[0]].cue
        else:
            card = CARDS[topic]
            answer = card.text[en]
            state["last"] = "card"
            links = [topic]
            if topic in ("home", "goal", "contact", "hui"):
                links = {"home": ["why", "work"], "goal": ["goal", "character"], "contact": ["contact", "notes"],
                         "hui": ["studio", "bio"]}[topic]
            if topic == "work":
                links.append("character")
            if topic in ("games", "anime", "music"):
                links.append({"games": "storm", "anime": "panelroam", "music": "sound"}[topic])
            slug = topic.split(".")[0]
            if not state["choices"] or slug not in [x.split(".")[0] for x in state["choices"]]:
                state["choices"] = []
                if theme_for(topic) != "all":
                    state["interests"] = [theme_for(topic)]
            state["topic"] = topic
            state["seen"] = [k for k in state["seen"] if k != slug][-9:] + [slug]
            suggestions = followups(topic, en)
            cue = card.cue
            if topic == old and last == "card" and (topic in PICKS or topic == "hui") and not re.search(PAGE, q):
                answer = (PICKS[topic] if topic in PICKS else ASIDES["attitude"].text)[en]
                state["last"] = "repeat"
            elif mode == "curated" and topic in REQUIRED and self.voice and self.search and len(q) <= 150:
                # Do not pass raw chat history, current DOM, URLs, cookies or a page's text.
                # Resolve short references into their selected public subject first.
                short = ordinal(q) is not None or re.search(PAGE, q) or len(q) < 5
                query = localized(en, "讲讲这一小节。", "Tell me about this section.") if short else question
                try:
                    generated = self.voice.reply(query, answer, en, card.title[en], topic)
                    if (isinstance(generated, str) and re.search(REQUIRED[topic][en], generated, re.I)
                            and generated != answer and valid_answer(generated, answer, en, self.search)):
                        answer, mode = generated, "generated"
                except (ValueError, OSError, RuntimeError):
                    pass
        if (mode == "curated" and (creative in BEATS or creative in SCENES) and self.voice and self.search
                and len(q) <= 150 and not re.search(PRIVATE + "|" + SENSITIVE, q)):
            try:
                take = self.voice.perform(question, answer, en, creative)
                # Echoing “你真好看” as the first sentence reverses the compliment.
                if (isinstance(take, str)
                        and re.split(r"[。！？.!?，,]", take.strip().casefold(), maxsplit=1)[0].strip() != q.strip(" ?!~.。")
                        and not performance_issue(creative, take, answer, en, self.search)):
                    answer, mode = take, "generated"
            except (ValueError, OSError, RuntimeError):
                pass
        if state.get("preference") == "chat":
            suggestions = []
            if topic.startswith("aside:"):
                links = []
        state.pop("player", None)
        return {"text": answer, "links": [linked(k, en) for k in links], "questions": suggestions,
                "cue": cue, "context": clean_context(state), "mode": mode, "topic": topic}
