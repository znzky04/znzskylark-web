"""A second angle for a visitor, distinct from catalogue descriptions."""
from cards import CARDS

# What Megumi notices, with an example that isn't in the two-line pitch.
PICKS = {
    "character": ("我最在意回答前那一小段空白。声音还没合成好，角色已经能给你一个表情。你就知道，刚才那句话有人在听。",
                  "I care about the pause before a reply. A look while the voice is still being made can tell you your words landed."),
    "storm": ("我就喜欢它那点后劲。今天在台上痛快地回一句嘴，明天接班的那个人格可能就麻烦了。",
              "I like the delayed sting. A satisfying comeback today can leave tomorrow’s persona in trouble."),
    "gametrace": ("我喜欢翻那两行账。同一个请求号，怎么能领两次钱？只看最后的余额，偏偏会漏掉最有意思的线索。",
                  "I like the two ledger lines. Why would one request ID get paid twice? The final balance alone misses the best clue."),
    "workbench": ("我自己也有挑染，当然想知道换发色的时候，衣服怎么也跟着变了。把四张图摊开比，才好找出是哪一步动了手脚。",
                  "I have streaks in my hair. Of course I’d want to know why changing the hair also changed the clothes. Four studies give you something to compare."),
    "dialogue": ("读到一半卡住的时候，我最想有个人举手问一句「等等」。对谈里，第二个声音就能替听的人多问这一句。",
                 "When a paper loses me, I want someone to interrupt. The second voice in this project gets to ask the question I was holding onto."),
    "surf": ("两条都在响的声轨，相加的那一刻居然能刚好是零。我的耳机里要是只剩下这一个零，谁能猜出原来的两个声音？",
             "Two active tracks can add up to zero at one instant. If that one zero was all I had in my headphones, how could I guess the two originals?"),
    "skylark": ("我舍不得好看的壁纸，又嫌它跟字抢位置。它能让背景暗一点、行距松一点，还给我留住原来的构图。",
                "I like a good wallpaper until it competes with the words. Here I can dim it and open up the line spacing without losing the crop."),
    "panelroam": ("我很喜欢那两张分开的书签。一个记着回去听片尾曲，一个记着漫画读到哪儿，省得拿集数去猜话数。",
                  "I like the separate bookmarks. One reminds me to replay the ending song, the other remembers the manga chapter."),
    "why": ("看完八件作品，你知道他能做什么。翻这几句他自己写的话，你能听到他为什么愿意一版版重来。",
            "The projects show what he can do. His own note tells you why he keeps coming back to make one more version."),
    "bio": ("这里有他的网名，也有他对声音和角色的那点执念。我觉得这比先报一遍学校有意思。",
            "Here you get the nickname and his fascination with how a character should sound. I like starting there."),
    "goal": ("我就住在封面上，这个愿望当然跟我有点关系。我也想听听，换成我的声音他会不会一耳朵认出来。",
             "I live on the cover, so I have a stake in this wish. I wonder if he’d recognize a voice that fit me."),
    "study": ("从暑研时把声音拆开，到毕设时把声音交给角色。跟着时间往下读，这两个方向就连起来了。",
              "First he separated voices, later he gave a voice to a character. His education page joins the dots."),
    "favorites": ("他的收藏页翻一下，就能从格斗游戏转到恋爱喜剧。这个小转弯很有趣。",
                  "One turn takes you from fighting games to rom-coms. That little jump is my favorite part."),
    "sound": ("放一首歌，翻去读他的自述，音乐还会跟着走。这就是我想让你先来这里的原因。",
              "Start a track and go read his story. The music follows you. That’s what I like about starting here."),
    "music": ("他一边听爵士，一边也听游戏和动漫配乐。看着这几类放在一起，我就想知道他会怎么挑下一曲。",
              "Jazz sits next to game and anime scores in his collection. It makes me wonder what he would choose next."),
}

# These are deliberately different entry points, not abbreviated technical blurbs.
PLAIN = {
    "character": ("想象你问了一句话，对方先对你笑了一下，过一会儿才开口。小云雀让屏幕里的角色也能这样回应。笑一下，等她说话的那几秒就没那么空了。",
                  "You say something. The person facing you smiles, then starts speaking. Enze tried to give a character on screen that same little moment."),
    "storm": ("今天你替一个人做决定，明天换另一个人来过这一天。比如你回嘴图了个痛快，接班的人可能就要吃苦头。",
              "You make a choice today. A different persona takes over tomorrow and lives with it. Your clever comeback could be their problem."),
    "gametrace": ("你只点了一次领奖，网络卡了一下，游戏把同一张领钱单送了两遍。小云雀拿这个本地例子看，第二张一模一样的单子还会不会又领到钱。",
                  "You tap once. A network hiccup delivers the same ticket twice. This local example checks whether that second copy gets paid again."),
    "surf": ("两个人挤在一支麦克风前说话，录完只剩一段声音。现在想单独听其中一个人。拧小音量会让两个人一起变轻，麻烦就在这儿。",
             "Two people speak into one microphone. Now you want to hear just one. Turning down the volume makes both quieter. That’s the puzzle."),
    "workbench": ("把四张试稿铺在桌上，每张下面都贴一张写着画法的小纸条。喜欢这张的发色、那张的衣服？照着纸条就知道改过什么。",
                  "Imagine four sketches with a note under each one saying what changed. Like the hair here and the clothes there? Check the notes."),
    "dialogue": ("一篇论文里，一个人负责往下讲，另一个人随时打断，问问没听明白的地方。再给他们各配一个声音，你就能听这段对谈了。",
                 "One person explains a paper, the other stops to ask what something means. Give each a voice and you can listen to the conversation."),
    "panelroam": ("一边看动画，一边追漫画，最怕忘了两边各看到哪。它把两边连起来，又给你留了两张单独的书签。",
                  "Watch the anime, read the manga and save your place in each. The two pages are connected, with a separate bookmark on each side."),
    "skylark": ("想留着喜欢的壁纸，又想看清上面的长段文字。这个插件可以把背景压暗些，把字排松些，壁纸不用重新裁。",
                "Keep your wallpaper. Dim it a little and give the writing more room so a long answer is easier to read."),
}

COMPARISONS = {
    ("character", "surf"): (
        "同样跟声音打交道，方向正好倒过来。SURF 把混在一起的人声拆开，虚拟人把声音、嘴型和表情合起来。我偏心后者，毕竟我也想学会开口。",
        "They pull in opposite directions. SURF separates mixed voices. The avatar brings a voice, lips and expressions together. I lean toward the avatar. I’d like a voice too."),
    ("character", "storm"): (
        "这两个都在做「回应」。Persona Storm 把你的选择留到明天结算，虚拟人恨不得在开口前就先回应你。想亲手试我选前者，想认识小云雀我选后者。",
        "Both are about a response. Persona Storm lets your choice catch up with you tomorrow. The avatar tries to respond before speaking. Pick the game to play, the avatar to get to know Enze."),
    ("gametrace", "storm"): (
        "一个请你故意做个难选的决定，一个要查清你明明只点了一次，为什么会领两次钱。我会先玩 Persona Storm，再去 GameTrace AI 当一回查账的人。",
        "One gives you a tough decision. The other asks why a single tap paid twice. I’d try the choice in Persona Storm, then inspect the ledger in GameTrace AI."),
    ("character", "dialogue"): (
        "虚拟人琢磨一句话开口前，脸上该有什么表情。论文对谈琢磨这句话说完后，谁该插进来问一句。巧的是，对谈页拿来示范的就是他的虚拟人毕设。",
        "The avatar handles what a face does before a line. The paper project asks who should interrupt after it. Its example actually uses the avatar thesis."),
    ("dialogue", "surf"): (
        "我拿耳机给你比划一下。SURF 2024 要把录在一起的两个人声分开。SURF 2025 从一篇文章开始，写成两个人一问一答的台本，再给他们配上声音。",
        "SURF 2024 separated two voices in one recording. SURF 2025 started with an article and turned it into a conversation between two speakers."),
    ("panelroam", "workbench"): (
        "想追一个已经喜欢上的角色，就去 PANELROAM，从动画一路翻到漫画。想自己试着画一个，我会摊开 CelFrame 的四张试稿，一起挑发色。",
        "For a character you already love, follow the anime into its manga in PANELROAM. To design one, I’d lay out the four CelFrame studies and compare hair colors."),
    ("skylark", "workbench"): (
        "CelFrame 帮你查一张图是怎么画出来的，Skylark 解决选好图之后字怎么排才清楚。我会先挑图，再给上面的文字腾地方。",
        "CelFrame shows what went into an image. Skylark helps the writing stand out once the image is there. I’d pick the art and then make room for the words."),
}


def contrast(keys, blurbs, en):
    pair = tuple(sorted(k.split(".")[0] for k in keys))
    if pair in COMPARISONS:
        return COMPARISONS[pair][en]
    a, b = keys
    left, right = CARDS[a].title[en], CARDS[b].title[en]
    if en:
        return f"{left} lets you {blurbs[a][1]}. {right} lets you {blurbs[b][1]}. My first stop would be {left}."
    return f"在《{left}》里，你能{blurbs[a][0]}。换到《{right}》，就能{blurbs[b][0]}。让我选的话，我先去前一个。"
