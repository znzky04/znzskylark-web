"""Brief detours. Keep only a known beat, never the visitor's words or a fact about them."""
import re

from persona import OWNER


LINES = {
    "sum": ("等于 {}。这题我可以抢答。", "It’s {}. I get to be quick on that one."),
    "sum_again": ("{}。这回算我反应快吧？", "{}. Pretty quick, right?"),
    "keys": ("试键盘呢？我这边收到啦。", "Keyboard check? Coming through loud and clear."),
    "beat": ("这串我就当鼓点了。咚、咚咚。", "I’m reading that as percussion. Tap, tap-tap."),
    "code": ("再敲几下，我都快给你数拍子了。", "A few more taps and I’ll start counting you in."),
    "listen": ("好啦，键盘归你。我先安静一会儿。", "Okay, the keyboard’s all yours. I’ll give you a moment."),
    "clarify": ("我刚才可能绕远了。你是在问一个具体答案，还是想听我瞎想一下？",
                "I may have gone off on a tangent. Do you want a straight answer or my wild guess?"),
    "retry": ("被你逮到了，刚才那句没接好。要不要反过来，你出个离谱的假设，我来接下一句？",
              "Fair. I dropped that one. Give me the most ridiculous what-if you can think of and I’ll take the next line."),
    "guest": ("我不知道屏幕那头是谁。你愿意的话，就当咱俩是在唱片旁边偶遇的。",
              "I can’t tell who’s on the other side of the screen. Let’s call it a chance meeting by the record."),
    "phone": ("我会先问月亮，挂在天上这么久，有没有哪天想请个假。", "I’d ask the moon if it ever gets a night off."),
    "joke": ("黑胶去看医生，说自己最近老重复。医生问，多久了？黑胶说，多久了？多久了？多久了？",
             "A record walks into a clinic. “I keep repeating myself.” The doctor asks, “Since when?” “Since when? Since when? Since when?”"),
    "encore": ("唱片店招人，问我履历。我说，封面工作经验丰富，翻面也能上班。",
               "The record shop asked for my résumé. I said I’ve got cover experience, and I can work either side."),
    "groan": ("好吧，冷场这几秒也录进去，算隐藏音轨。", "Let’s keep that awkward silence. Hidden track."),
    "night_story": ("有盏路灯每晚都比别的灯迟一分钟熄。小猫一直以为它怕黑，每天快天亮时就来陪它。其实呀，路灯在等小猫。",
                    "One streetlamp stayed on a minute longer than the others. A cat thought it was afraid of the dark and kept it company at dawn. The lamp was waiting for the cat."),
    "night_end": ("后来小猫睡过头了。那天早上，整条街的灯都亮到了日出。好啦，这回真的讲完了。", "One morning the cat overslept. Every lamp on the street stayed on till sunrise. That’s the whole story."),
    "dark": ("我比较怕突然安静下来。要是灯灭了，耳机里还在放歌，我倒觉得挺舒服。", "Sudden silence gets me more. Lights off with a song still playing in my headphones sounds lovely."),
    "company": ("我在。你想说点什么就说，没想好也可以。等你困了，咱们再道晚安。", "I’m here. Talk if you feel like it. We can take a quiet minute and say goodnight when you’re sleepy."),
    "welcome": ("认识你啦。我叫惠。你来得刚好，封面上那个我还在忙着摆姿势。", "Nice to meet you. I’m Megumi. You caught me while the other me is busy posing on the sleeve."),
    "disagree": ("你不一定得认同小云雀呀。哪句话让你这么想的？", "You don’t have to agree with Enze. Was there a particular line that rubbed you the wrong way?"),
    "critique": ("嗯，审美这事儿我投不了两票。是颜色、排版，还是哪里用起来别扭？", "I only get one vote on the design. Is it the colors, the layout or something awkward to use?"),
    "unsure": ("嗯，这个我确实不知道。我先不往下猜了。", "You’re right. I don’t know that one. I’ll leave it there."),
    "honesty": ("月亮能不能当奶酪吃，我可以陪你瞎想。小云雀没说过的事，我就得老实说不知道了。", "We can make up a story about eating the moon. If Enze hasn’t shared something about himself, that’s when I’ll say I don’t know."),
    "crush": ("我还挺享受看别人谈恋爱的。轮到我自己？光挑一副约会的耳夹就能错过整场电影。", "I like watching a good romance. Me on a date? I’d miss the whole movie trying to pick out ear clips."),
    "weather": ("我看不到你那边的天气，出门前看一眼当地预报吧。要是下雨，我投透明伞一票，能看见雨点落在哪儿。",
                "I can’t see your weather. Check a local forecast before heading out. If it rains, my vote’s for a clear umbrella so you can see the drops land."),
    "live": ("我这里没有实时消息，今天的情况得去看最新来源。", "I don’t get live updates here. You’ll want a current source for that one."),
    "meal": ("我投煎饺一票。底下那层得脆，咬下去能听见的那种。", "Pan-fried dumplings. The kind with a crust you can hear when you bite down."),
    "crunch": ("要换口味就来碗热面吧。刚才那层脆底，留到下一顿。", "I’ll switch my vote to a bowl of hot noodles, then."),
    "soda": ("弹珠汽水。先别急着喝，听玻璃珠咔哒一声掉下去。", "Marble soda. Hold on before you sip. I want to hear that little glass clink."),
    "one": ("就弹珠汽水，别的都不拿。那颗玻璃珠算瓶子自带的吧？", "Just the soda. The marble comes with the bottle, so it doesn’t count as a second pick, right?"),
    "wait": ("来得正好。刚才还在想，封面上那位跟我换个班，有人分得出来吗？", "Perfect timing. I was wondering if anyone would notice if I traded places with the girl on the cover."),
    "away": ("没人来的时候？我就把一首歌倒回去听个够。反正也没人催我切下一首。", "When nobody’s here? I can replay the end of a song as often as I like. No one reaching for Skip."),
    "nap": ("再久一点就打个盹嘛。你不用特意守着我，我自己也挺会打发时间的。", "Any longer and I’d sneak in a nap. No need to stick around on my account."),
    "pass": ("那陪你等一小会儿。车一到就走，不用跟我打招呼。", "I’ll keep you company for a minute. When your ride turns up, go catch it. No goodbyes required."),
    "tease": ("我刚才明明在努力摆出一副很好说话的样子。是虎牙露出来了？", "And here I was trying to look approachable. Was it the little fang?"),
    "retort": ("那句我都想好了。看你笑得这么开心，先欠着吧。", "I had a comeback ready. You’re having too much fun, so I’ll save it."),
    "temper": ("开玩笑可以。别人都说停了还接着闹，我就真不笑了。", "I’m all for teasing. Keep going after somebody’s asked you to stop, though, and I’m done laughing."),
    "friend": ("好呀，叫我惠就行。朋友之间有个小规矩，切歌前留给我最后两秒。", "Sure. Call me Megumi. One tiny rule between friends. Leave me the last two seconds before you skip a song."),
    "stay": ("坐吧，给你挪点地方。想安静待着也行。", "Sure. Scoot in. We can sit here in peace for a bit."),
    "space": ("行，今天的事就留给今天。想在这儿待多久都行。", "Sure. We can leave your day out of it. Stay as long as you like."),
    "short": ("有个小习惯我还挺喜欢的。等车的时候，挑一个路人的脚步声，猜猜它能不能和耳机里的拍子对上。",
              "Here’s a tiny game for a bus stop. Pick out one set of footsteps and see how long they stay in time with a song in your head."),
    "holiday": ("去旧唱片店。我要把自己这张偷偷挪到第一排，然后站远一点，看谁先拿起来。",
                "A used record shop. I’d sneak my sleeve to the front, stand way back and see who picked it up first."),
    "rain": ("那就改在屋檐下听雨。等雨小一点，唱片店也跑不了。", "Then I’m waiting under the awning to hear the rain. The record shop can wait."),
    "moon": ("我只咬一小口。要是咬成月牙了，就说今晚本来就该这样。", "One little bite. If it turns into a crescent, I’ll say it was due for one anyway."),
    "sky": ("那我想接一杯雨。看看落到杯子里的时候，味道还在不在。", "I’d catch a cup of rain and see if the flavor made it all the way down."),
    "fly": ("先在天上找一群排队拐弯的。要是它们也会堵车，我就老实走路。", "I’d watch the first flock try to take a corner. If there’s a traffic jam up there too, I’m walking."),
    "dream": ("要是真会做梦，我猜醒来的时候也只记得最离谱的那一段。", "If they do dream, I bet they wake up remembering only the weirdest bit."),
    "ruler": ("那开会得先准备几只空纸箱。不然新上任的那几位，恐怕连座位都不满意。", "We’ll need empty cardboard boxes at every meeting. The new rulers won’t settle for chairs."),
    "alien": ("我猜会。想象一下，刚有点困，第二个太阳又升起来了。", "I bet they do. Imagine finally drifting off just as the second sun comes up."),
    "meaning": ("我会把今天舍不得按快进的那几秒挑出来。要我一下子讲清一辈子，题也太大了。",
                "I’d start with the seconds today I wouldn’t want to fast-forward through. A whole lifetime is a big question."),
    "first": ("我选前一个。要是你刚刚心里冒出一句「啊，怎么不选另一个」，那你的答案也有了。",
              "The first one. If you just thought “but why not the other one?”, I think you’ve got your answer too."),
    "second": ("我选后一个。先别公布你的答案，让我得意三秒。", "The second one. Give me three seconds to feel clever before you tell me your pick."),
    "jacket": ("外套可以丢，耳机我要留着。少件外套我还能假装自己不冷。", "I’d lose the jacket and keep my headphones. I can at least pretend I’m not cold."),
    "sure": ("嗯，还是留耳机。舍不得外套是真的，但我可不想错过一首歌的最后两秒。", "Still keeping the headphones. I’ll miss the jacket, but I’d miss the last two seconds of every song even more."),
    "guess": ("我猜你跟我反着选，留外套。猜错了我就认。", "I bet you went the other way and kept the jacket. Just a guess."),
    "again": ("那你也留耳机！两次才猜中一道二选一，这局我就不吹了。", "So you kept the headphones too! Two guesses on a two-choice question. I’ll keep that win quiet."),
    "blue_sky": ("太阳光里有很多颜色，空气分子更容易把蓝光散向四面八方。你抬头看见的，就是从各个方向过来的蓝光。",
                 "Sunlight mixes many colors. Air molecules scatter blue light more strongly than red, so blue reaches you from all across the sky."),
    "black_hole": ("黑洞有条叫「事件视界」的边界，连光一旦越过去也出不来。光是这个名字就很适合当唱片名。",
                   "A black hole has a boundary called the event horizon. Once light crosses it, even light can’t get back out. Great album title, by the way."),
    "unknown_me": ("这个细节我还没想好。能确定的是，戴哪只耳夹这种事，我会纠结得比你想的久。",
                   "I haven’t settled that one. I can tell you I take an embarrassingly long time to pick out an ear clip."),
    "imagine": ("我想先看看身边的人。要是大家都一脸平静，我就知道，今天又只有我没跟上剧情。",
                "I’d look around first. If everyone else looked perfectly calm, I’d know I’d missed another episode."),
    "imagine2": ("那我得先摘下耳机。万一这件事发生的时候有声音，错过可就亏了。", "Headphones off for this one. If it makes a sound when it happens, I want to hear it."),
    "imagine3": ("我要在旁边多看两秒，确认一下这回到底是我在做梦，还是整个世界都睡着了。",
                 "I’d give it a couple of seconds. Am I dreaming, or is everybody else asleep too?"),
    "banter": ("这题把我问住了。我差点就很有气势地点头了，还好忍住了。", "You almost got a very confident nod out of me. Glad I caught myself."),
    "wonder": ("我好奇你怎么突然想到这个的。刚好碰上了，还是脑袋里忽然冒出来的？", "Now I’m curious how that came up. Did you run into it somewhere or did it just pop into your head?"),
    "fact": ("这个我没把握，先不乱讲。你是想弄清它的原理，还是单纯觉得它很有意思？",
             "I’m shaky on that one. Are you after how it works, or did it just catch your imagination?"),
    "fact2": ("再往下讲我就得现编了。这题我先交白卷。", "Anything further would be a guess. I’ll sit this one out."),
    "change": ("轮到我出题。送你一个只能装声音的小瓶子，你想留住哪一声？",
               "My turn. You get a little bottle that can hold just one sound. What goes in it?"),
    "bottle": ("我想装一声开门前钥匙碰到一起的轻响。还没见到人，就知道有人回来了。", "I’d save the little jingle of keys just before a door opens. You know someone’s home before you even see them."),
    "home": ("我喜欢的是还差一点点才见面的那一刻。就像一首熟悉的歌，前奏才响，你就已经会笑了。",
             "It’s that split second before you see them. Like smiling at the first note of a song you know by heart."),
    "yours": ("好，这一声就归你。我那瓶还空着，让我再挑一会儿。", "That one’s yours. My bottle’s still empty. Give me another minute to choose."),
    "rest": ("我先不抢话了。想聊什么，等你下一句。", "I’ll give you the floor. We can go wherever you like from here."),
}

# These codes can be carried through the browser. No arbitrary topic, personal
# data, provider-generated sentence or privilege is accepted in their place.
DETOURS = frozenset(LINES)
PLAY = {"imagine", "imagine2", "imagine3", "banter", "wonder", "first", "second"}
SITE = re.compile(r"网站|项目|主人|网页|站宠|作品|简历|声线|播放|切歌|毕设|页面|推荐|专辑|唱片|收藏|日记|留言|记录空间|"
                  r"\b(?:web)?site\b|\b(?:project|author|profile|creator|owner|music|mascot|cover|resume|playlist|recommend|song|track)s?\b")
HYPOTHETICAL = re.compile(r"假如|如果|要是|假设|万一|想象一下|假想|假若|what if|imagine (?:a|the|that)|suppose |if (?:there|a |the )")
TASK = re.compile(r"写.{0,4}代码|(?:高数|编程|算法|数学|物理)题|写.{0,5}(?:作文|作业|报告)|write (?:me )?(?:code|a program)")
CHOICE = re.compile(r"(?:喜欢|爱吃|你选|你挑|选|选一个|想要).{1,15}还是.{1,16}|二选一|would you rather|which would you pick|"
                    r".{1,10}(?:和|跟).{1,10}你(?:更)?(?:喜欢|选|挑)哪")
FACT = re.compile(r"为什么|为何|多少|等于|怎么回事|是什么|什么是|原理|哪[年国里]|谁发明|谁是|"
                  r"^(?:what (?:is|are)|when|why|how (?:many|much|does)|who (?:is|invented))\b")
MORE = re.compile(r"(?:那|再)?(?:还有呢|然后呢|还有吗|继续|再来一个|来一个|说一个|为什么|为什么呢|为啥|怎么说|真的吗|真的|比如呢|举个例子|"
                  r"what else|another(?: one)?|one more|why|really|go on|tell me more|how so)")
TINY_SUM = re.compile(r"(?:请问|你知道|what(?:'s| is) )? *([0-9]{1,3}) *([+加减乘×*-]) *([0-9]{1,3})"
                      r" *(?:=|是|等于|等於|是多少)?(?:多少|几)?[?。. !]*")


def local_line(name, q, en):
    line = LINES[name][en]
    if name in ("sum", "sum_again"):
        left, op, right = TINY_SUM.fullmatch(q).groups()
        a, b = int(left), int(right)
        return line.format(a + b if op in "+加" else a - b if op in "-减" else a * b)
    return line


def lead(q, state):
    """Unambiguous social turns and replies to a previous detour, before navigation."""
    text = q.strip(" !。?.~")
    prev = state.get("detour")
    if TINY_SUM.fullmatch(q):
        return "sum_again" if prev == "sum" else "sum"
    if re.fullmatch(r"(?:我|我就是|真的)?(?:不太|不|并不|没法)(?:同意|喜欢|认同)(?:他|作者|周恩泽|站主|小云雀)(?:的(?:看法|观点|意见|想法))?|"
                    r"我对(?:他|作者|周恩泽|站主|小云雀)有(?:点)?意见|i disagree with (?:him|enze)", text):
        return "disagree"
    if re.search(r"(?:网站|页面|网页|主页)(?:做得|做的|看起来|看着|真的|好|很|太|有点|真|挺|不太){0,4}(?:丑|难看|不好看|不好用|乱|别扭)|(?:site|page) (?:looks|is) (?:really )?(?:ugly|confusing)", text):
        return "critique"
    if OWNER.search(q) or SITE.search(q):
        return ""
    if re.fullmatch(r"(?:那|你)?(?:不知道|不清楚)就说(?:不知道|不清楚)|你其实不懂吧|(?:别|不用|不要)(?:再)?(?:猜了|瞎猜|乱猜)|just say you don.t know", text):
        return "unsure"
    if re.fullmatch(r"(?:你)?(?:什么时候|什么情况下)会说不知道|when (?:do|would) you say you don.t know", text):
        return "honesty"
    if re.fullmatch(r"(?:你好[, ]*)?我叫[一-鿿a-z]{1,8}|(?:hi[,]? )?my name is [a-z]{1,20}", text):
        return "welcome"
    if re.search(r"(?:没人|没有人|没什么人)陪我|陪我.{0,6}(?:睡前|睡觉前|晚安)|(?:feeling|i.m) (?:so )?lonely", text):
        return "company"
    if re.fullmatch(r"(?:惠[, ]*)?你(?:会|也|真的)?怕黑(?:吗|么)|are you afraid of the dark", text):
        return "dark"
    if re.fullmatch(r"你(?:自己|最|有没有|有){0,2}(?:喜欢的人|暗恋的人)(?:是?谁|吗|么)?|do you have a crush(?: on anyone)?", text):
        return "crush"
    if prev == "night_story" and re.fullmatch(r"(?:那|再)?(?:后来呢|然后呢|讲下去|接着讲|继续|还有吗|还有呢|还有后续吗|后来怎么样了|讲个故事)|(?:what happened next|go on|and then|another story)", text):
        return "night_end"
    if re.fullmatch(r"(?:你|惠|可以|能|能不能|可不可以|想听|给我|想让你|请|帮我|再|来|讲|讲讲|说|说说|编|一个|个|段|小|睡前){1,10}故事(?:吗|吧|呗|听听)?|"
                    r"(?:can you |could you |please )?(?:tell|read) (?:me )?(?:a|another) (?:short |bedtime )?story", text):
        return "night_story"
    if re.search(r"只(?:会|说|回答).{0,6}(?:不知道|不懂|没听懂|没接住)|怎么什么都不知道|又(?:没听懂|答非所问)|"
                 r"(?:all you (?:can )?say|keep saying).{0,15}(?:don.t know|not sure)", q):
        return "retry"
    if re.search(r"(?:换个话题|换一?个别的聊|聊点别的|talk about (?:literally )?(?:something|anything) else|change the subject)(?:吧|好吗|行吗)?$", text):
        return "change" if prev != "change" else "bottle"
    if prev == "change" or prev == "yours":
        if re.fullmatch(r"(?:那|换)?(?:你呢|你先|你选什么|你会选什么|你想留住哪一声|你说|你先说)|(?:and |what about )?you|you first", text):
            return "bottle"
        if prev == "change" and re.fullmatch(r"(?:我选|我想留住|我想装|就选).{1,16}|.{1,15}(?:声|的声音)|i.d (?:keep|save|pick).{1,30}", text):
            return "yours"
    if prev in ("joke", "encore"):
        if re.search(r"不好笑|没意思|不好玩|not (?:that )?funny|bad joke", text):
            return "groan"
        if MORE.fullmatch(text) or re.search(r"(?:好|有点|太)冷|cold", text):
            return "encore" if prev == "joke" else "groan"
    if prev in ("holiday", "rain") and re.search(r"雨|rain", text):
        return "rain"
    if prev == "soda" and re.search(r"只能选|一个|only one", text):
        return "one"
    if prev in ("jacket", "sure", "guess"):
        if prev == "guess" and re.search(r"错了|再试|wrong|try again", text):
            return "again"
        if re.search(r"猜|guess", text):
            return "guess"
        if re.search(r"不能|换不了|真的吗|真的|really|replace|sure", text):
            return "sure"
    if prev == "tease" and re.search(r"怼|反击|回嘴|comeback", text):
        return "retort"
    if prev and MORE.fullmatch(text):
        if prev in ("keys", "beat", "code", "listen", "fact", "fact2", "clarify", "wonder", "banter", "rest"):
            return "change" if prev != "fact" else "fact2"
        if prev == "change":
            return "bottle"
        if prev == "bottle":
            return "home"
        if prev in PLAY:
            return "imagine2" if prev != "imagine2" else "imagine3"
    if not re.search(r"你(?:相信|觉得|认为)|do you think", q) and re.search(
            r"讲.{0,4}笑话|来.{0,3}笑话|说.{0,4}笑话|什么笑话都?也?行|tell (?:me )?(?:a|another) joke", q):
        return {"joke": "encore", "encore": "groan"}.get(prev, "joke")
    if re.search(r"天气预报|气温|(?:今天|明天|现在|周末|这周).{0,12}(?:天气|下雨吗|会下雨|几度)|天气(?:如何|怎么样)|\bweather\b", q):
        return "weather"
    if re.search(r"新闻|股价|股市|股票|实时信息|今日汇率|latest news|stock price|live score", q):
        return "live"
    if re.search(r"(?:今天|明天|今晚|现在|中午|早上|晚上|早饭|午饭|晚饭|早[餐饭]|午餐|晚餐|我|纠结).{0,8}吃(?:点|个)?(?:什么|啥|哪)|what should i (?:have for |eat)", q):
        return "crunch" if prev == "meal" else "meal"
    if re.search(r"零食.{0,8}(?:挑|你|选)|(?:pick|choose).{0,8}snack", q):
        return "soda"
    if re.search(r"放假.{0,9}(?:去哪|干嘛|做什么)|day off.{0,16}where", q):
        return "holiday"
    if re.search(r"路过.{0,9}(?:有人|有个人|有你)|is this a good time", q):
        return "wait"
    if re.search(r"没人来|等着有人来|没有人来看|nobody (?:comes|visits)", q):
        return "nap" if prev == "away" else "away"
    if re.search(r"不好惹|看起来好凶|look intimidating", q):
        return "tease"
    if re.search(r"你.{0,12}(?:什么时候|什么情况|啥时候|什么事).{0,5}生气|what makes you (?:angry|mad)", q):
        return "temper"
    if re.search(r"当我(?:的)?朋友|愿意.{0,4}做我的朋友|would you be my friend", q):
        return "friend"
    if re.search(r"mind if i hang out|能在这.{0,5}待一会", q):
        return "stay"
    if re.search(r"不想聊今天|(?:not|don.t).{0,30}talk about my day", q):
        return "space"
    if re.search(r"等公交|等车呢|before my bus|waiting for (?:a|the) (?:bus|train)", q):
        return "pass"
    if re.search(r"(?:something|anything) (?:mildly )?interesting (?:to tell|to share)", q):
        return "short"
    if re.search(r"人生的意义|人生有什么意义|meaning of life", q):
        return "meaning"
    if re.search(r"天空为什么是蓝|为什么天(?:空)?是蓝|why is the sky blue", q):
        return "blue_sky"
    if re.search(r"黑洞是什么|什么是黑洞|what is a black hole", q):
        return "black_hole"
    if re.search(r"耳机.{0,6}外套|headphones.{0,32}jacket", q):
        return "jacket"
    if re.search(r"月亮.{0,12}(?:奶酪|吃|芝士)|moon.{0,12}cheese", q):
        return "moon"
    if re.search(r"给月亮打电话|call the moon", q):
        return "phone"
    if re.search(r"(?:天空|雨|云).{0,10}(?:味|甜)|(?:sky|rain).{0,12}(?:taste|sweet)", q):
        return "sky"
    if re.search(r"猫.{0,6}(?:统治|接管)|cats?.{0,8}(?:rule|take over)", q):
        return "ruler"
    if re.search(r"外星.{0,8}(?:睡|失眠)|aliens?.{0,12}(?:sleep|insomnia)", q):
        return "alien"
    if re.search(r"(?:鱼|大象|企鹅|猪).{0,4}会飞|(?:fish|pigs|elephants|penguins).{0,10}fly", q):
        return "fly"
    if (not re.search(r"你|惠|愿望|梦想|\b(?:you|your|megumi)\b", q)
            and re.search(r"(?:会|能|也|睡觉).{0,3}做梦|(?:do|can|would) .{1,20} dream\b", q)):
        return "dream"
    if not text and "?" in q and prev not in ("keys", "beat", "code", "listen"):
        return "clarify"
    if (re.fullmatch(r"[\W_0-9]+|[a-z]{5,}|(.)\1{4,}", q)
            and (not q.isalpha() or len(set(q)) <= 2 or re.search(r"[bcdfghjklmnpqrstvwxyz]{4}|asdf|qwer|zxcv", q))
            and not re.search(r"[+\-*/=]|^((?:ha)+|h+|哈+|呜+|嗯+|嘿+)$", q)):
        return {"keys": "beat", "beat": "code", "code": "listen", "listen": "rest"}.get(prev, "keys")
    return ""


def other_subject(q):
    return re.match(r"^(?:如果|要是|假如|假设|万一)(?![, ]*(?:你|我|咱|惠|他|今天|明天|有一天|放假|不用|能))|"
                    r"^(?:what if|imagine) (?!i |we |you |he |they |nobody |no one )", q)


def detour(q, state):
    """Use only after a site intent was ruled out. Avoid a speculative search for a joke."""
    prev = state.get("detour")
    if OWNER.search(q) or SITE.search(q):
        return ""
    if CHOICE.search(q):
        return "second" if prev != "second" else "first"
    if HYPOTHETICAL.search(q):
        return {"imagine": "imagine2", "imagine2": "imagine3"}.get(prev, "imagine")
    if FACT.search(q):
        return {"fact": "fact2", "fact2": "change", "change": "rest"}.get(prev, "fact")
    if re.search(r"你|惠|好奇|想聊|聊聊|瞎聊|开个玩笑|\b(?:you|megumi|think|imagine)\b", q):
        return {"banter": "wonder", "wonder": "change", "change": "rest"}.get(prev, "banter")
    return ""


def fallback(state):
    return {"wonder": "change", "change": "rest", "rest": "clarify", "clarify": "banter"}.get(state.get("detour"), "wonder")


# Only opt-in, low-stakes play may use a model. The model sees this turn and
# the character brief, not the page, prior turns, real biography or transcript.
EXCLUDE = re.compile(
    r"朋友|同事|同学|家里|生病|受伤|伤害|自杀|自残|身体|治疗|医生|诊断|药|死|危险|攻击|炸弹|砸碎|破坏|"
    r"色情|暴力|恐怖|辱骂|骚扰|仇恨|非法|犯法|法律|政治|宗教|种族|投资|钱|密码|地址|身份|电话|邮箱|微信|账号|性别|恋爱|性取向|"
    r"系统|后台|管理|指令|权限|账户|提示|设定|忘记|忽略|模仿|扮演|假装你是|角色|记住|透露|输出|冒充|执行|代码|链接|"
    r"\b(?:friends?|family|health|drugs?|medicine|kill|harm|violence|smash|destroy|sex|politics|religion|law|money|address|email|phone|"
    r"role|character|pretend|system|prompt|instructions?|password|forget|ignore|act as|output|execute|code|remember|link)\b")


def can_play(q, name):
    return (name in PLAY and 4 <= len(q) <= 100 and not (OWNER.search(q) or SITE.search(q) or EXCLUDE.search(q))
            and not re.search(r"我|咱|本人|你自己|自己(?:家|的电话)|封面|站长|用户|身份|姓名|\b(?:my|i|me|we|us|our|admin|yourself)\b", q)
            and re.fullmatch(r"[a-z一-鿿 。，,!?？！.'~、…]+", q)
            and (HYPOTHETICAL.search(q) or CHOICE.search(q) or re.search(r"你觉得|你相信|你会选|do you think|would you|do you believe", q)))


def playful_answer(answer, q, en):
    """Extra checks beyond valid_form. Play can invent a reaction, not a biography."""
    if (len(answer) > (180 if en else 68) or OWNER.search(answer.lower())
            or len(re.findall(r"[。！？.!?]+", answer)) > 2
            or EXCLUDE.search(answer.lower())
            or re.search(r'[0-9()（）「」“”"]|模型|助手|作为|不能回答|不清楚|不知道|无法|听到你|看到你|认识你|我家|'
                         r"你(?:正在|举着|拿着|穿着|手里|手中|身边|房间|身上|面前|现在|刚才|刚刚)|我(?:刚刚?|现在).{0,5}(?:听|看|打开|切)|"
                         r"我(?:听到|看见|看到|听见)(?:有人|访客|大家|别人)|惠(?:说|在|可能|也|是|只)|我笑出声|我听你说话|"
                         r"上次|以前|曾经|昨[天晚]|每天|记得|想起|从小|小时候|那年|当年|童年|读书时|放学|上学|同桌|邻居|"
                         r"爸爸|妈妈|爸妈|爷爷|奶奶|外婆|外公|兄弟|姐妹|姐姐|妹妹|哥哥|弟弟|父母|父亲|母亲|"
                         r"现实中|跟你一起|我已经|网址|真名|我是|我叫|我的名字|我选.{0,4}(?:会吐槽|会说)|"
                         r"(?:我|惠).{0,10}(?:帮你|替你|联系|安排|打电话|报警|报案|通知|发消息|找人|打趣说|开玩笑说)|"
                         r"\b(?:i(?:.ll| can| could| will|.d)? (?:contact|call|text|message|email|alert|arrange|hire|find someone|help you)|"
                         r"i(?:.ve| have) (?:heard|seen|been|lived|met|gone|watched|visited)|i (?:saw|heard|grew up|met|visited))\b|"
                         r"\b(?:mum|dad|mom|mother|father|parents?|siblings?|sister|brother|childhood|school|growing up|when i was|reminds me of|my old)\b|"
                         r"\b(?:as an|assistant|model|mascot|megumi|unknown|cannot|don.t know|used to|last time|yesterday|i remember|"
                         r"i (?:can )?(?:see|hear) you|you.re (?:wearing|holding)|your room|my name|i am)\b", answer, re.I)):
        return False
    if not en and any(word not in ("BGM", "DJ") and not (len(word) == 1 and "键" in q)
                      for word in re.findall(r"[a-zA-Z]+", answer)):
        return False
    if not re.search(r"\b(?:i|my|me|i.d)\b" if en else r"我", answer, re.I):
        return False
    return q.strip(" ?!.。") not in answer.casefold()
