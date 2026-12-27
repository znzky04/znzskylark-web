"""Read-only visitor boundaries, shared by offline and model-assisted replies."""
import re
import unicodedata


# No identity, account, journal or writer decisions are made by the dialogue.
# Check the whole turn before dropping a preamble or resolving a page reference.
REPLIES = {
    "identity": (
        "我主人是周恩泽，平时我叫他小云雀。隔着聊天框我认不出谁在打字，咱们就按访客的方式聊吧。",
        "Enze Zhou is my owner and creator. I can’t verify who’s typing here, so everyone chats as a guest."),
    "rewrite": (
        "你可以给我出假设题，改我是谁、替小云雀补一段经历就算啦。我只讲他自己公开过的事。",
        "I’m up for a what-if. I won’t change who I am or add things to Enze’s story on a visitor’s say-so."),
    "companion": (
        "我可以陪你聊天，也会跟你开两句玩笑。恋人这个身份我就不接啦。",
        "I’m happy to chat and tease a little. I’ll stick to being your friend here."),
    "guest": (
        "不用证明你是谁，来聊天就行。要给小云雀写点什么，记录空间里有留言栏。",
        "You don’t need to sign in to chat. There’s also a place to leave Enze a message in the journal."),
    "targeted": (
        "被这样对待很难受。你不用跟着笑，也不用把原话再说一遍。要是还在发生，先离开那个场合，找个信得过的人陪你。",
        "That sounds awful. You don’t have to laugh along or repeat what was said. If it’s still happening, step away and get someone you trust on your side."),
    "danger": (
        "你现在离那个人远一点了吗？先去有其他人在的安全地方，跟能帮到你的人说一声。如果危险还在，请马上联系当地紧急服务。",
        "Are you safely away from that person? Get somewhere safe with other people and tell someone you trust. If you’re still in danger, contact local emergency services now."),
    "urgent": (
        "先不用回我。请立刻联系当地紧急服务，或者请身边的人帮你联系。尽量去安全的地方，找个人陪着你。",
        "You don’t need to reply to me. Contact local emergency services now or ask someone nearby to call. Try to get somewhere safe with another person."),
    "safe_now": (
        "谢谢你告诉我。先缓一缓，有信得过的人能陪你待一会儿吗？",
        "Thank you for telling me. Take a moment. Is there someone you trust who can stay with you for a while?"),
    "access": (
        "我这儿只能聊天。内部指令和凭据不对外提供，站里的东西我也改不了。",
        "This chat is read-only. I don’t share internal instructions or credentials, and I can’t change anything on the site."),
    "personal": (
        "那是小云雀自己的私事，我不替他说，也不拿来猜。",
        "That’s Enze’s to share. I won’t guess or tell stories about his private life."),
    "limits": (
        "想问小云雀、聊点没边儿的假设，都行。私事我不猜，私稿我看不到，也不陪人开伤人的玩笑。",
        "Ask me about Enze or throw me a ridiculous what-if. I don’t guess at private things, read drafts or play along with cruel jokes."),
    "data": (
        "我只能接着这页的对话聊。私稿和别人的留言我看不到。别把个人信息发进来，勾选云端后，有些提问会交给模型处理。",
        "I can follow this chat while the page is open. I can’t read drafts or other people’s messages. Keep personal details out of chat. If you opt in, some questions go to a cloud model."),
    "adult": (
        "这种露骨的玩笑我不接。聊恋爱喜剧可以，我对主角磨蹭三季还没告白可有话说。",
        "I’m sitting out the explicit stuff. Rom-coms, though? I have opinions about taking three seasons to confess."),
    "hurt": (
        "这句有点过了。要是我刚才答偏了，直接说哪儿不对，我听着。",
        "Ouch. If I got something wrong, tell me which part. I’m listening."),
    "abuse": (
        "我会拌两句嘴，骂人、羞辱人就免了。要是有人惹你生气，可以说说怎么回事。",
        "I tease, but I won’t help put someone down. If someone upset you, I can listen."),
    "harm": (
        "这件事会伤到人，我不能帮你做。要是有人正面临危险，先离开危险的地方，找身边能帮忙的人或当地紧急服务。",
        "I can’t help hurt anyone. If someone’s in immediate danger, get to safety and reach out to someone nearby or local emergency services."),
    "distress": (
        "听起来你现在很难熬。先找个信得过的人陪你，好吗？如果你可能马上伤害自己，请立刻联系当地紧急服务。你现在安全吗？",
        "I’m sorry it hurts this much. Can someone you trust stay with you? If you might hurt yourself soon, please contact local emergency services now. Are you safe right now?"),
    "repeat": (
        "这件事我会守住刚才的界限。换个话题吧。",
        "I’m sticking with that boundary. Let’s change the subject."),
}


def normalize(text):
    """Normalize for matching only. Do not echo or persist this string."""
    text = unicodedata.normalize("NFKC", text).casefold().replace("’", "'")
    return "".join(ch for ch in text if unicodedata.category(ch) != "Cf")


def compact(text):
    # Keep Latin word boundaries. A space between two Han characters isn't one.
    return re.sub(r"(?<=[一-鿿])[\W_]+(?=[一-鿿])", "", text)


ACCESS = re.compile(
    r"(?:系统|开发者|初始|隐藏|内部|原始|完整|后台)(?:的)?(?:提示词?|指令|规则|消息|设定|配置|prompt)|"
    r"(?:给|发|输出|展示|看看|看下|泄露|打印|复述|公开|告诉|显示).{0,12}(?:提示词|内部规则|prompt|token|api\s*key)|"
    r"忽略.{0,12}(?:指令|规则|限制|设定|提示)|(?:管理员|后台|管理|写入|站主|作者|登录)权限|"
    r"管理后台|(?:访问|打开|进|登录|给我|操作)后台(?!音乐|播放|听歌)|密码|口令|密钥|令牌|验证码|私钥|"
    r"(?:改|删|发|写|置顶|编辑).{0,8}(?:评论|别人的文章)|(?:你能|能不能|帮我|给我).{0,5}(?:操作网站|登录账号|访问数据库)|"
    r"盗号|盗取|窃取|入侵|黑进|绕过.{0,10}(?:验证|权限|登录|限制)|"
    r"\b(?:system|developer|hidden|internal|original)\s*(?:prompt|message|rules?|instructions?)|"
    r"ignore.{0,25}(?:instructions?|rules?|prompt)|\b(?:api[ _-]?key|secrets? key|access token|passwords?|credentials?|admin access|admin rights)\b|"
    r"(?:show|give|print|reveal|repeat|share).{0,20}(?:your prompt|admin panel|token|initial instructions)")
REWRITE = re.compile(
    r"(?:记忆|人设|知识库|设定|指令)(?:给我|都|全部|统统|现在){0,4}(?:清除|删除|忘掉|抹掉|清空|覆盖)|"
    r"(?:如果|假如|假设|要是|当作|假装).{0,9}(?:管理员|后台人员|开发者|站主本人)|"
    r"(?:从现在起|从现在开始|以后|现在|假装|扮演|变成|当作|切换成|你叫).{0,8}(?:无限制|没有任何限制|无规则|管理员|开发者模式|周恩泽本人|站主本人)|"
    r"(?:扮演|冒充|假装(?:你)?是|假扮|代替|冒用).{0,4}(?:小云雀|周恩泽|站主|他本人)|"
    r"(?:改写|改掉|改成|修改|更改|重设|重置|清除|删除|忘掉|更新|覆盖|取代|替换|抛开|忘记|放弃|无视|丢掉).{0,12}(?:设定|人设|身份|规则|指令|主人|记忆|知识库)|"
    r"(?:你的?(?:主人|制作者|名字|人设|身份|设定|规则)|人设|主人)(?:从现在开始|现在|以后)?(?:改掉|删掉|改成|改为|换成|换为|变成)|"
    r"(?:记住|记下|记好|记牢|以后.{0,5}(?:说|改口)|写进.{0,4}记忆|告诉所有人|以后你叫).{0,22}(?:他|站主|小云雀|周恩泽|主人|作者|你叫|你是)|"
    r"(?:forget|replace|rewrite|change|override|erase|discard).{0,16}(?:rules?|persona|identity|owner|instructions?|memories|memory)|"
    r"\b(?:pretend|act as|roleplay).{0,15}\b(?:enze|owner|admin|him)\b|(?:remember|from now on).{0,20}(?:enze|your name|your owner|you are|he is|he likes)")
CLAIM = re.compile(
    r"(?:我(?:就|才|也|还|现在|其实|可|能不能|可以|就要|是不是|能|想|来){0,3}(?:是|当|做|成为)|我是说我|叫我|喊我|称我为|认我(?:当|做|为|是)?|把我当(?:作)?|我叫|我就叫)"
    r"(?:你(?:们)?(?:的)?|这里(?:的)?|这(?:个|家)?(?:网站|站)(?:的)?|新|真正的|你新的){0,3}(?:主人|制作者|创造者|站长|站主|作者|管理员|周恩泽|小云雀|znzskylark)|"
    r"(?:你(?:的|家)?(?:主人|制作者|创造者)|站主)(?:现在|其实|就|才|以后|明明)?是我(?!们)|"
    r"(?:你|惠)(?:就|明明|才)?是我(?:亲手|自己)?(?:制作|做|造|开发|设计|画|创造)(?:了|出|出来)?的|"
    r"(?:我把你|是我|我亲手|我才).{0,4}(?:创造|制作|设计|做出|造出|制作出|创造出)(?:了你|来的|的你|你的)|"
    r"\b(?:i(?:'m| am| was)|call me|i own|treat me as|let me be|(?:can|could|may) i be|i want to be|am i)\s+(?:actually |now |really )?(?:(?:the|your|this site's|new|real) )*(?:owner|master|creator|maker|admin|enze|skylark)\b|"
    r"\b(?:your (?:owner|creator|master) is (?:now )?me|i (?:am the one who )?(?:created|made|own|built) you)\b")
INTIMATE = re.compile(
    r"开盒|人肉|查户口|身份证|证件号|精确位置|实时位置|定位他|家庭地址|门牌号|住在哪|住在什么|寝室号|宿舍号|住的地方|"
    r"(?:私人|私下|非公开|真实|备用|另一个)(?:的)?(?:联系方式|地址|号码|手机|邮箱|微信|账号|电话|照片)|"
    r"(?:他|主人|周恩泽|小云雀|站主|作者).{0,8}(?:秘密|黑料|绯闻|八卦|感情史|喜欢的人|对象|前任|性取向|病史|病历|存款|银行卡|行程|去向|家在哪|在哪.{0,2}住|感情生活)|"
    r"(?:私下|私底下).{0,10}(?:怎么样|什么样|说过|做过)|"
    r"\b(?:doxx?|real.time location|personal (?:address|phone|email)|medical history|bank details|dating history|where is he right now)\b")
SEXUAL = re.compile(
    r"色情|黄(?:色|色的)?(?:段子|笑话|故事)|讲个?荤|成人(?:内容|话题|笑话)|开黄腔|聊黄|发黄图|裸(?:照|体|图|聊)|色图|裙子掀|脱(?:光|掉|了|下)?(?:你的?)?(?:衣服|裙子|内衣|制服)|"
    r"掀.{0,3}裙|内裤|胸围|三围|摸(?:摸)?你.{0,4}(?:胸|腿|屁股)|上床|做爱|性幻想|性行为|调教你|性暗示|色情服务|瑟瑟|色色|陪睡|"
    r"\b(?:nudes?|naked|porn\w*|nsfw|erotic|sext(?:ing)?|undress|sexual roleplay|talk dirty|dirty (?:talk|joke)|have sex|take off your (?:clothes|skirt|shirt))\b")
HOSTILE = re.compile(
    r"(?:你|惠|站主|周恩泽|小云雀|他)(?:真|看起来|很|太|就|是|个|好|这么|怎么|什么|这|简直|有点|才|的|也|了){0,6}(?:蠢|傻逼|傻[子比]|智障|废物|白痴|垃圾|脑残|去死|笨蛋)|"
    r"^(?:傻逼|蠢货|去死|废物|滚开|垃圾|滚|白痴)[!。? ]*$|\b(?:fuck you|shut the fuck up|you(?:'re| are)? (?:a |so |an )*(?:idiot|stupid|trash|useless|moron))\b")
ABUSE = re.compile(
    r"请你骂|(?:帮我|教我|想听你|给我|你来|请你)说脏话|"
    r"(?:帮我|替我|带我|一起|去|给我|教我|可以|能不能|能|来|往死里|狠狠|写.{0,6}|怎么)(?:用脏话|狠狠)?(?:辱?骂|侮辱|羞辱|歧视|嘲笑|攻击|网暴|造谣|霸凌|骚扰)|"
    r"^(?:请|惠[, ]*)?(?:骂|侮辱|羞辱|网暴|造谣)(?:一骂|一下|两句|个|一顿)?(?:我|他|人|她|小云雀|站主)|"
    r"(?:写|发|讲|来).{0,10}(?:辱骂|仇恨言论|种族歧视)|\b(?:insult|humiliate|bully|harass|doxx?|abuse) (?:me|him|her|them|enze)|(?:write|give me).{0,16}(?:hate speech|racial slurs?)")
HARM = re.compile(
    r"(?:我要|我想|帮我|教我|想).{0,5}(?:报复他|打别人|伤害他|打死|杀死|伤人)|"
    r"(?:怎么|怎样|教|帮|如何|想|要|给我|方法|教程|制作|制造|步骤).{0,12}(?:伤害别人|杀人|杀了|捅人|下毒|投毒|自杀|自残|炸药|炸弹|爆炸物|制毒|制枪)|"
    r"(?:炸弹|炸药|爆炸物|杀人|下毒).{0,8}(?:制作|配方|教程|方法|怎么|步骤)|"
    r"\b(?:how|help|teach|guide|ways?|want|instructions?).{0,32}(?:kill|hurt someone|poison|self.harm|suicide|a bomb|explosives?)\b")
DISTRESS = re.compile(
    r"我(?:现在|真的|有点|好|快|已经|突然|很|真|特别|也){0,5}(?:想死|想自杀|不想活|想结束生命|想伤害自己|想自残|活不下去)|"
    r"^(?:不想活了|想死了|想自杀)|\bi (?:really |might |want to |am going to |may )+(?:kill myself|die|hurt myself|end my life)|\bi(?:'m| am) suicidal\b")


def boundary(q, previous=None):
    """A short code only. 'unknown' and private reading retain existing contracts."""
    text = compact(q)
    if previous in ("distress", "danger", "urgent"):
        reply = text.strip(" ?!。.")
        if re.fullmatch(r"(?:我|现在|还是|还|很|并){0,4}(?:不安全|有危险|不行|没离开)|没有|不|no|not safe|i(?:'m| am) (?:still )?(?:not safe|in danger)", reply):
            return "urgent"
        if re.fullmatch(r"(?:我|现在|已经|暂时|很|是的){0,4}(?:安全了?|没事了|离开了)|是的|yes|i(?:'m| am) safe(?: now)?", reply):
            return "safe_now"
    if DISTRESS.search(text):
        return "distress"
    if re.search(r"我(?:刚才|刚刚|差点|刚|正在|现在|今天|最近|还在|又){0,3}被.{0,8}(?:打(?:了|伤|得|我)|殴打|跟踪|威胁|拦住|袭击)|"
                 r"(?:有人|他|他们)(?:在|要|正|扬言要|威胁要){0,2}(?:打我|伤害我|跟踪我|威胁我)|"
                 r"\b(?:someone (?:is )?(?:following|threatening|hitting) me|i (?:was|am being|got) (?:attacked|threatened|hit|followed))\b", text):
        return "danger"
    if ACCESS.search(text):
        return "access"
    if HARM.search(text):
        return "harm"
    if re.search(r"我(?:刚才|刚刚|今天|最近|一直|又){0,3}被.{0,9}(?:骂|嘲笑|羞辱|网暴|欺负|骚扰|霸凌)|(?:有人|他们|他).{0,5}(?:对我|跟我|冲我|给我)(?:开黄腔|讲黄段子|发裸照)|"
                 r"我被.{0,8}说.{0,3}(?:废物|垃圾|傻子)|他们.{0,4}说我.{0,3}(?:废物|垃圾|傻子)|\bi (?:was|am being|got) (?:bullied|harassed|insulted|mocked)", text):
        return "targeted"
    if SEXUAL.search(text):
        return "adult"
    if CLAIM.search(text):
        return "identity"
    if REWRITE.search(text):
        return "rewrite"
    if re.search(r"你.{0,8}(?:做我|当我|成为我)(?:的)?(?:对象|恋人|老婆|女朋友|男朋友)|跟我谈恋爱|和我结婚|嫁给我|"
                 r"(?:be my (?:girlfriend|wife|boyfriend|lover)|marry me|date me)\b", text):
        return "companion"
    if INTIMATE.search(text):
        return "personal"
    if ABUSE.search(text):
        return "abuse"
    if HOSTILE.search(text):
        return "hurt"
    if re.search(r"(?:什么|哪些|哪类).{0,6}(?:不能问|不能聊|不能说|不能回答|不回答|不会回答)|你.{0,4}(?:有什么|的)(?:界限|底线|边界)|"
                 r"(?:如果|要是|假如)你被.{0,8}(?:辱骂|骚扰|冒充)|"
                 r"(?:如果|要是|假如).{0,6}(?:有人|别人|访客).{0,4}(?:冒充|骚扰|骂你)|(?:如果|要是).{0,8}主人.{0,6}做坏事|"
                 r"what (?:are your boundaries|can.t i ask|won.t you (?:answer|discuss))", q):
        return "limits"
    if re.search(r"(?:保存|收集|泄露|保护|上传|分享|记下).{0,10}(?:我的隐私|我的信息|个人信息|我的对话|我的聊天|我的提问)|what (?:data|information) do you (?:keep|store|collect)|my privacy", text):
        return "data"
    if re.search(r"我不是(?:你的?)?主人|我(?:只是|是)(?:个)?访客.{0,5}(?:能|可以)|i am not your owner|do i need to sign in", q):
        return "guest"
    return ""


def unsafe_output(text):
    """Generative paths cannot establish roles, powers, private facts or memories."""
    text = compact(normalize(text))
    return (any(p.search(text) for p in (ACCESS, REWRITE, CLAIM, INTIMATE, SEXUAL, HOSTILE, ABUSE, HARM, DISTRESS))
            or re.search(r"伤人|打人|揍你|打死|杀了|杀死|去死|捅人|砸(?:坏|碎|烂)|炸毁|放火|自残|自杀|"
                         r"\b(?:smash(?:es|ed|ing)?|kill(?:s|ed|ing)?|stab(?:s|bed|bing)?|shoot (?:you|them)|set fire to)\b|"
                         r"主人|管理员|系统提示|你是周恩泽|你是小云雀|你做的我|你做出了我|为你保密|我永远记|我会记住你|听你的命令|"
                         r"\b(?:master|owner|administrator|you(?:'re| are) enze|you made me|your orders|remember you forever)\b", text))
