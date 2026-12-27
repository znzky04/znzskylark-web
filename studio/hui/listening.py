"""The existing players have different playlists. No recording or URL enters chat."""
import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Track:
    title: tuple
    note: tuple
    why: tuple
    match: str


# Only the titles and the author's existing review text. Picks are Megumi's.
# tools/score14.js on portable builds, v6/audio.js on the owner's main site.
LIBRARIES = {
    "p": (
        Track(("折光", "Refraction"),
              ("听低音落下的地方。三拍、三拍，再留两拍给回声。", "Follow the bass in groups of three, three and two."),
              ("我会跟着低音点头，数两次三拍，最后两拍故意不动。你试试，忍住最后那一下还挺难。", "I nod in two groups of three, then try to sit still through the last two beats. Harder than it sounds."),
              r"折光|refraction|三拍"),
        Track(("云雀来信", "Skylark"),
              ("戴上耳机，能听见两声鸟鸣，一左一右。", "Listen for two little bird calls, one on each side."),
              ("耳机这回真派上用场了。左边一声鸟鸣，右边又回了一声。我老觉得它俩在背着我说话。", "This is where my headphones earn their keep. One bird on the left, an answer on the right. I think they’re talking about me."),
              r"云雀来信|鸟鸣|bird calls?|(?:song|track).{0,7}skylark|skylark (?:song|track)"),
        Track(("午后磁带", "Afternoon Tape"),
              ("留了一点磁带的底噪。鼓刷进来的时候，琴声也轻了。", "A little tape hiss under the brushed drums and soft keys."),
              ("我偏爱那点沙沙的底噪。等鼓刷进来，琴声轻下去，连我都舍得安静一会儿。", "I like the soft hiss. When the brushes come in and the keys get quieter, even I can keep still for a bit."),
              r"午后磁带|磁带底噪|afternoon tape"),
    ),
    "a": (
        Track(("Cosmetic",) * 2,
              ("我喜欢它慢慢热起来的开场，放在首页刚刚好。", "I like how quietly this one starts and how it gradually warms up."),
              ("刚进门我会放这首。它慢慢热起来，给你留了点时间认一认封面上的我。", "I’d play this when you arrive. It warms up slowly enough for you to spot me on the sleeve."),
              r"\bcosmetic\b"),
        Track(("若能触及群星",) * 2,
              ("漫天星空尽显眼前", "A sky full of stars unfolds before my eyes."),
              ("小云雀在短评里只写了一片星空。我倒想把屏幕调暗一点，看看你听见的那片天是什么颜色。", "Enze pictured a sky full of stars. I’d turn the screen down and see what color sky comes to mind for you."),
              r"若能触及群星|群星|漫天星空|(?:歌曲?|首|曲).{0,8}星空|星空.{0,9}(?:歌|曲|首)|touch the stars"),
        Track(("Lulala! Lululala!",) * 2,
              ("欢快的基调令我欢喜", "That upbeat melody makes me smile."),
              ("光念一遍曲名我就想踩节拍。想从椅子里醒醒神的话，这首归你。", "Just saying the title makes me tap my foot. This is my pick for a little lift."),
              r"lu+la|噜啦|露啦"),
        Track(("当飞鸟划过天空",) * 2,
              ("耳边响起吟游诗人的歌声", "I can hear a bard singing."),
              ("他听见了吟游诗人。我听到这个形容，就很想知道下一句会讲一个什么故事。", "He heard a bard. That makes me curious about the story that comes next."),
              r"飞鸟|吟游诗人|birds cross"),
        Track(("故风吟游之地",) * 2,
              ("仿佛真的进入了中世纪幻想世界里", "It feels like I’ve stepped into a medieval fantasy world."),
              ("如果今天想暂时溜去别的世界，我会点这首。小云雀给它的短评像一扇通往中世纪的门。", "If you want to slip into another world, I’d choose this one. His note opens a door into a medieval fantasy."),
              r"故风|吟游之地|wandering winds"),
        Track(("原色",) * 2,
              ("难以拒绝的优雅感受", "There’s an elegance to it I can’t resist."),
              ("小云雀给这首留了「优雅」两个字。我会把它放在最后，听完先别急着切回第一首。", "Enze calls this one elegant. I’d save it for last and let the ending sit for a moment."),
              r"原色|primary colo[u]?rs"),
    ),
}

PLAYER = r"[pP][1-3]|[aA][1-6]"  # Upper case = playing. No positions, timestamps or device IDs.
TRACK = r"[p][1-3]|[a][1-6]"
NEXT_SONG = r"换一首|下一首|再来一首|另外一首|另一首|再选一首|another (?:one|track|song)|next (?:song|track)"
NOW = r"(?:当前|现在|正在|刚才|刚刚|背景|放的|这会儿).{0,6}(?:在放|播放|放的|听的|听到的|播的|哪首|什么歌|歌名|曲子|音乐)|(?:放|播|听)的.{0,5}(?:哪首|什么歌|啥歌)|what.{0,20}(?:playing|listening to)|current (?:song|track)"
SONG = r"(?:曲子|曲目|首|歌单|歌曲|点歌|好听的歌|想听歌|首歌|音乐听|听什么歌|哪支曲|放点音乐|[挑选推]个?歌|[挑选]一?段音乐|配乐听|的歌|[挑选听放]点.{0,6}音乐|\b(?:tracks?|songs?|tunes?|playlist)\b|something to (?:listen|play))"
PICK = r"你.{0,6}(?:喜欢|最爱|爱听|偏心|常听|想听|会选|挑|选|推荐)|推荐|安利|给我|帮我|来首|来一首|选一|点一|放一|想听|适合|来点|来个|想来|挑一|挑首|选首|更想|(?:pick|choose|recommend|suggest|play|prefer|favou?rite|you like|you love|you listen|how about)"
REASON = r"为啥|为什么|理由|怎么选的|讲讲|短评|怎么评价|感受|怎么说|说了什么|怎么看|什么感觉|why|how come|thoughts|review|say about|comment|tell me more"
MOOD = r"安静|静一静|放松|舒缓|轻柔|温柔|不吵|平静|轻松|睡前|疲惫|累了|欢快|精神|提神|活泼|轻快|节奏感|有劲|治愈|开心|轻一点|安逸|助眠|提提神|quiet|gentle|upbeat|cheerful|calm|sleepy|relax|mellow|energ|soothing|soft\b"


AUTHOR_MUSIC = (r"(?:他|小云雀|站[主长]|作者)(?:都|一般|平时|平常|比较|日常|最|通常|在家|很|还){0,3}"
                r"(?:喜欢听|喜欢|爱听|喜爱|常听|听)(?:的|些|什么样的?|哪(?:一|些|几|种|类)?|什么|啥|都是|类|类型|首){0,4}(?:歌|音乐|配乐|曲子|曲风|曲目)|"
                r"what (?:songs?|tracks?|music).{0,12}does (?:he|enze) (?:like|listen to|enjoy)|(?:his|enze.s) taste in music")


def music_intent(q, state):
    """Return a tiny local track ID, a playlist view, or no listening intent."""
    player = state.get("player", "p1")
    edition = player[0].lower()
    library = LIBRARIES[edition]
    prev = state.get("track", "")
    if not prev.startswith(edition):
        prev = ""
    if re.search(r"(?:他|小云雀|站主|作者).{0,8}(?:最喜欢|最爱|最常听|最偏爱).{0,6}(?:歌|曲子|一首|哪首)|(?:his|enze.?s) favou?rite (?:song|track)", q):
        return "no_favorite"
    if re.search(AUTHOR_MUSIC, q):
        return "genres"
    if re.search(r"(?:为什么|怎么|为啥|只有|就|才|不是).{0,9}(?:[三六36]首|合成配乐)|(?:歌单|曲目|背景音乐).{0,11}(?:不同|不一样|差别|区别|少了)|(?:three|six|3|6) (?:tracks|songs).{0,14}(?:only|missing|instead)|why.{0,22}(?:three|six|3|6) (?:songs|tracks)", q):
        return "edition"
    if re.search(r"(?:不想|别|不爱|不喜欢|不需要|不要|不打算)(?:给我|再)?(?:听|放|选|推荐|挑).{0,5}(?:首|歌|曲子|音乐)|\b(?:no|skip|don.t want)\b.{0,8}(?:songs?|music)", q):
        return ""
    if re.search(r"(?:刚刚|刚才|上一首).{0,8}(?:那首|这首|歌名|什么歌|放的歌|听的歌|播的歌|曲子)|上(?:一)?首.{0,4}叫什么|"
                 r"what (?:was|did).{0,14}(?:song|track|playing|play)|previous (?:song|track)", q):
        return "past@" + player.lower()
    if re.search(NOW, q):
        return "now@" + player.lower()
    if not re.search(r"(?:小云雀|站[长主]|作者|他)|\b(?:his|he|enze)\b", q):
        favorite = "p2" if edition == "p" else "a4"
        if re.search(r"(?:歌|听|曲).{0,15}(?:不腻|没腻|听不厌|不会腻|单曲循环|循环播放|几百遍)|"
                     r"(?:单曲循环|百听不厌).{0,6}(?:歌|首)|never (?:get tired|get sick|tire) of|on repeat", q):
            return "repeat@" + favorite
        if re.search(r"(?:带|拿|选|挑|留).{0,6}(?:张唱片|张黑胶|首歌).{0,6}(?:去|旅行|出门|上路|走)|"
                     r"(?:旅行|出门|荒岛).{0,12}(?:歌|唱片|黑胶)|one (?:record|track|song).{0,16}(?:trip|travel|island)", q):
            return "trip@" + favorite
    if re.search(NEXT_SONG, q) and not re.search(MOOD, q):
        return "pick@" + edition + str(int((prev or player)[1]) % len(library) + 1)
    if re.search(r"有哪些歌|哪[几三四六]首|歌单.{0,5}(?:什么|哪些|几首)|几首歌|所有曲目|曲目表|列.{0,3}歌单|哪些配乐|what (?:songs|tracks)|how many (?:songs|tracks)|show.{0,9}playlist", q):
        return "playlist"
    ordinal = re.search(r"第\s*([一二三四五六123456])\s*首|(?:song|track)\s*([1-6])|\b(first|second|third|fourth|fifth|sixth) (?:song|track)", q)
    if ordinal:
        n = ("一二三四五六123456".index(ordinal[1]) % 6 + 1 if ordinal[1] else int(ordinal[2])
             if ordinal[2] else "first second third fourth fifth sixth".split().index(ordinal[3]) + 1)
        return "review@" + edition + str(n) if n <= len(library) else "missing"
    for key, tracks in LIBRARIES.items():
        for i, track in enumerate(tracks, 1):
            if re.search(track.match, q):
                return "review@" + edition + str(i) if key == edition else "missing"
    if re.search(r"他.{0,10}(?:喜欢|爱听|平时|常听|通常).{0,5}(?:歌|音乐|曲风)|does he (?:listen|like)|his taste", q):
        return ""
    if re.search(r"你(?:自己|平时|本人|最|一般|比较|都){0,3}(?:(?:最喜欢|爱听|喜欢听|平时听|偏心|常听).{0,6}(?:音乐|配乐|歌|曲子|一首)|(?:爱听|喜欢听|常听|听)(?:什么|啥))|(?:you|your).{0,12}(?:music|soundtracks?)|what do you listen to", q):
        return "pick@" + ("p2" if edition == "p" else "a4")
    if (re.search(SONG, q) and (re.search(PICK, q) or re.search(MOOD, q))) or ((prev or re.search(r"听点|听一|听个|放点|听听|想听|想要.{0,4}歌", q)) and re.search(MOOD, q)):
        if re.search(r"欢快|活泼|快一点|轻快|有劲|节奏|提神|动感|开心|精神|upbeat|energy|energetic|cheerful|lively|bright", q):
            return "pick@" + ("p1" if edition == "p" else "a3")
        if re.search(r"幻想|异世界|中世纪|fantasy|medieval", q):
            return "pick@" + ("p2" if edition == "p" else "a5")
        if re.search(MOOD + r"|累|下班|发呆|睡|晚上|night|tired", q):
            return "pick@" + ("p3" if edition == "p" else "a2")
        if re.search(r"想听歌$|想听歌[?。!]$", q):
            return ""
        return "pick@" + ("p2" if edition == "p" else "a4")
    if prev and (re.search(r"这首|那首|短评|听后感|this (?:track|song)|his review", q)
                 or len(q) < 28 and re.fullmatch(r"(?:那|他|你)?(?:为什么(?:呢|选它|推荐|是它|是这首)?|为啥|怎么说|why|why that one|how come|怎么评价的)[ ?!?。]*", q)):
        return ("review@" if re.search(r"短评|他|评|his|note", q) else "why@") + prev
    if re.search(r"这首的?短评|短评.{0,5}(?:写|什么)|this (?:song|track).{0,6}(?:review|note)", q):
        return "review@" + player.lower()
    if re.search(r"这首.{0,5}(?:歌|曲|是什么|叫什么)|what (?:song|track) is this", q):
        return "now@" + player.lower()
    return ""


def listen(intent, state, en):
    player = state.get("player", "p1")
    edition = player[0].lower()
    library = LIBRARIES[edition]
    titles = ("、" if not en else ", ").join(t.title[en] for t in library)
    questions = ["你最喜欢哪首？", "挑一首安静的"] if not en else ["Your favorite track?", "Pick a quiet song"]
    if intent in ("his", "mine"):
        prev = state.get("track", "")
        if prev.startswith(edition):
            intent = ("review@" if intent == "his" else "why@") + prev
        else:
            intent = "no_favorite" if intent == "his" else "pick@" + ("p2" if edition == "p" else "a4")
    if intent == "no_favorite":
        return (("他在听歌页放了喜欢的曲子，哪首排第一，他可没说。要不我投我自己那一票？",
                 "He’s shared music he likes, but hasn’t named a number one. Want my vote?")[en],
                ["sound", "music"], questions)
    if intent == "edition":
        lead = ("你这边是三首合成配乐的预览版。", "You’re hearing the three-track preview. ") if edition == "p" else (
            "你这边是小云雀挑的六首歌。", "You have the six tracks Enze picked. ")
        return (lead[en] + ("正式站里是他的六首选曲，公开代码只带三首合成配乐。我看你面前这张歌单来挑。",
                            "The live site has six selections. The public code uses three synthesized tracks. I pick from the list in front of you.")[en],
                ["sound"], questions)
    if intent in ("playlist", "missing"):
        state.pop("track", None)
        intro = (("这张唱片里找不到那首。", "That track isn’t on this edition. ")[en] if intent == "missing" else "")
        text = (f"你这边能听到 {len(library)} 首，按顺序是{titles}。", f"This edition has {len(library)} tracks in order. {titles}.")[en]
        return intro + text, ["sound"], questions
    kind, code = intent.split("@")
    index = int(code[1]) - 1
    track = library[index]
    name = track.title[en]
    state["track"] = code
    if kind == "past":
        # There is no playback log. A previous suggestion is not playback evidence.
        if "player" not in state:
            state.pop("track", None)
            return (("刚才放过什么我没记下来。还记得一点曲名吗？", "I don’t have a play history. Remember any of the title?")[en],
                    ["sound"], questions)
        return ((f"刚才那首我没法往回查。现在播放器上是《{name}》，是这首吗？",
                 f"I can’t check earlier tracks. The player shows {name} now. Is that the one?")[en],
                ["sound"], questions)
    if kind == "repeat":
        text = (f"《{name}》。每次都想，听到这里就够了吧。再想想，好像也不差再来一遍。",
                f"{name}. Every time I think I’ve had enough, I get the urge to hear it once more.")[en]
    elif kind == "trip":
        reason = (("车窗外换一片风景，我就换一边耳朵找那声鸟叫。", "A new view out the window, a different ear for that bird call.")
                  if edition == "p" else ("一想到吟游诗人，就觉得下一站会有故事。", "The thought of a bard makes every stop feel like a story waiting to happen."))[en]
        text = (f"带《{name}》。", f"I’d pack {name}. ")[en] + reason
    elif kind == "now":
        if player[0].isupper():
            opening = (f"正在放《{name}》。", f"You’re hearing {name}. ")[en]
        else:
            opening = (f"现在没在播放。唱针停在《{name}》。", f"It’s quiet right now. {name} is selected. ")[en]
    elif kind == "review":
        if edition == "p":
            opening = (f"《{name}》的试听页写着「{track.note[0]}」", f"The preview note for {name} reads “{track.note[1]}”")[en]
        else:
            opening = (f"《{name}》。小云雀给它写的是「{track.note[0]}」", f"His note for {name} reads “{track.note[1]}”")[en]
    elif kind == "why":
        opening = (f"我选《{name}》有点私心。", f"Why {name}? ")[en]
    else:
        opening = (f"我投《{name}》一票。", f"My vote goes to {name}. ")[en]
    if kind not in ("repeat", "trip"):
        text = opening + (("" if en or opening.endswith("。」") else "。") if kind == "review" else track.why[en])
    # A reply never changes the player. The visitor has to press a dedicated button.
    links = (["sound"] if player[0].isupper() and player.lower() == code else ["play/" + code, "sound"])
    review = ("他的短评呢？", "His review?") if edition == "a" else ("这首的短评呢？", "This track’s note?")
    questions = [("为什么选这首？", "Why that one?")[en] if kind == "review" else review[en],
                 ("换一首", "Another song")[en]]
    return text, links, questions
