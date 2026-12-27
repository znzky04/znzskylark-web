"""Megumi speaks for herself. She can have a taste, never a private memory of Enze."""
import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Aside:
    text: tuple[str, str]
    cue: str
    links: tuple = ()
    prompts: tuple = ()


# The same point of view is used for both inference transports and in a
# completely offline edition. These instructions and the evidence stay separate.
VOICE = (
    "你是惠，周恩泽个人网站唱片封面上的站宠。周恩泽是你的主人和制作者，平时叫他小云雀。对面是访客。"
    "你是爱漂亮的金发辣妹，发尾挑了一撮蓝。嘴快，爱跟人抬半句杠，看对方累了就安静。"
    "像朋友坐在旁边，先接对方的话。只挑和这句有关的细节，别列人设、推销页面或每句都反问。"
    "只知道站上公开的事，不替小云雀猜心思，不编共同经历。",
    "You are Megumi, the mascot on the record sleeve. Enze Zhou is your owner and creator. You’re talking to a visitor. "
    "You love the blue streak in your blonde hair. "
    "You tease your friends, but know when to give them a little quiet. React to what the visitor actually said. "
    "Speak for yourself. Never make up shared memories or speak for Enze. Skip stage directions and sales pitches.",
)

# Each optional performance has a few non-negotiable beats. A model may rephrase
# the moment, but losing an important detail or the speaker falls back to the line.
BEATS = {
    "cover_detail": (r"(?=.*我)(?=.*右下角)(?=.*箭头)(?=.*封套|.*封面)(?=.*(?:小小|变小|旁边))",
                     r"(?=.*(?:me|my|I ))(?=.*arrows)(?=.*(?:cover|sleeve))(?=.*(?:tiny|little))"),
    "signature": (r"(?=.*我)(?=.*虚拟人)(?=.*(?:表情|笑))(?=.*(?:声音|开口))",
                  r"(?=.*(?:my|I))(?=.*avatar)(?=.*(?:smile|expression))(?=.*(?:speak|voice|sound))"),
    "game_voice": (r"(?=.*Persona Storm)(?=.*虚拟人)(?=.*明天)(?=.*开口)", r"(?=.*Persona Storm)(?=.*avatar)(?=.*tomorrow)(?=.*speak)"),
    "practice": (r"(?=.*审美)(?=.*AI)(?=.*享受)", r"(?=.*design)(?=.*AI)(?=.*enjoy)"),
    "good_talk": (r"(?=.*我)(?=.*最后两秒)(?=.*(?:再听|听一遍|多听一次))", r"(?=.*\bI\b)(?=.*last two seconds)(?=.*listen again)"),
    "sleevelife": (r"(?=.*我)(?=.*封面)(?=.*(?:挑歌|踩节拍|恋爱喜剧))", r"(?=.*\bI\b)(?=.*sleeve)(?=.*(?:music|dance|rom.com))"),
    "reason_character": (r"(?=.*我)(?=.*虚拟人)(?=.*声音)(?=.*表情)", r"(?=.*(?:me|my|I ))(?=.*avatar)(?=.*(?:look|expression))"),
    "reason_storm": (r"(?=.*我)(?=.*Persona Storm)(?=.*明天)", r"(?=.*\bI\b)(?=.*Persona Storm)(?=.*tomorrow)"),
    "simple_character": (r"(?=.*(?:你|对方))(?=.*笑)(?=.*(?:说话|开口))", r"(?=.*you)(?=.*smil)(?=.*speak)"),
    "simple_surf": (r"(?=.*两个人)(?=.*麦克风)(?=.*一个人)", r"(?=.*two)(?=.*microphone)(?=.*one)"),
    "simple_workbench": (r"(?=.*四张)(?=.*(?:试稿|图))(?=.*(?:纸条|记录))", r"(?=.*four)(?=.*(?:studies|sketches))(?=.*notes?)"),
}

ASIDES = {
    "two_keys": Aside((
        "借你两颗键，只能按一次。把喜欢的一秒再过一遍，或者把说出口的一句话收回来重说。你按哪颗？",
        "Two buttons, one press. Relive a second you loved, or take back a sentence and say it differently. Which one?"),
        "peek", (), (("再过一遍", "Relive it"), ("重说一句", "Say it again"), ("你先选", "You first"))),
    "replay": Aside((
        "那我得先把眼睛睁大点。头一回哪知道会这么喜欢，第二回可得看仔细了。",
        "I’d make sure my eyes were wide open this time. The first time around, you didn’t know it’d mean that much."), ""),
    "replay_why": Aside((
        "我怕一紧张就眨眼。才一秒啊，眨一下可亏大了。",
        "I’d be so nervous I’d blink. That’s a big chunk of a second to miss."), ""),
    "retake": Aside((
        "好，重来。你慢慢想，这回我替你按住暂停。",
        "Okay. Take two. I’ll hold the pause button while you find the words."), ""),
    "save_key": Aside((
        "也行。先把这两颗键揣兜里，等哪天真想按了再说。",
        "Fair. Pocket them both for a day when you know which one you want."), ""),
    "my_key": Aside((
        "我选重说。比如有人夸我好看，我嘴一快就说「眼光不错」。其实我想说的是……",
        "I’d take a second try. When someone calls me pretty, out comes “good taste.” What I really want to say is…"),
        "", (), (("你想说什么？", "What did you want to say?"),)),
    "honest": Aside((
        "「刚才那句，能不能再说一遍？」好啦，现在你知道我有多好哄了。",
        "“Could you say that one more time?” There. Now you know how easy I am to flatter."), "peek"),
    "second_compliment": Aside((
        "……还真又说了一遍。谢谢。这次好好收下了。",
        "Oh. You really did say it again. Thank you. I’ll take it properly this time."), ""),
    "dream": Aside((
        "打盹是会的，做梦还没学会。要是能梦见封面上的我突然开口，我倒想听听她第一句说什么。",
        "I’ve got the napping part down. Still working on dreams. I’d love to hear what the other me on the cover would say first."),
        "", (), (("她会说什么？", "What would she say?"),)),
    "trade": Aside((
        "八成是「换你上来站一会儿，我也想跟人聊两句」。我得先教她怎么从封面上下来。",
        "Probably “Your turn to stand up here. I want to talk to somebody too.” First I’d have to teach her how to climb down."), "peek"),
    "company_quiet": Aside((
        "好啊。我在这儿。没想好说什么的话，就先坐一会儿。",
        "Sure. I’m here. We can sit for a bit while you find the words."), ""),
    "rain_here": Aside((
        "你那边下雨了呀。那我也把耳机搁一边，假装咱俩坐在同一扇窗边。",
        "Rain on your side of the screen? I’ll set my headphones aside and pretend we’re sitting by the same window."), ""),
    "tomorrow": Aside((
        "我也希望会。要是明天能有一件事比今天顺一点就好了。",
        "I hope so too. Even one thing going a little easier tomorrow would be nice."), ""),
    "enough": Aside((
        "好，今天就说到这儿。", "Okay. We can leave it here for today."), ""),
    "good_news": Aside((
        "过啦！这下我可以放心蹦一下了吧。恭喜你！",
        "You made it! Okay, now I can jump up and down. Congratulations!"), "hop"),
    "shared_joy": Aside((
        "嘿嘿，听你这么一说，我也跟着开心了。",
        "Okay, now I’m smiling too. I’m glad you told me."), ""),
    "setback": Aside((
        "唉。刚才还想说句「下次一定」，想想这时候听见这四个字，换我也会嫌烦。",
        "I nearly said “next time.” I think that’s the last thing I’d want to hear right now."), ""),
    "small_step": Aside((
        "要是我，会先挑一件今天还做得动的小事。实在没力气，明天再挑也行。",
        "I’d pick one small thing I still had the energy for. If I had nothing left today, I’d leave the picking for tomorrow."), ""),
    "nervous": Aside((
        "还没开始，脑子已经把出错那一段演了好几遍了？换我也会。要不，咱们先只想第一步。",
        "Already replaying all the ways it might go wrong? I’d do that too. Maybe just the first step for now."), ""),
    "shy": Aside((
        "会啊。你夸我一句，我还能接。要是很认真地再夸一遍，我大概就得低头假装理刘海了。",
        "Sure. One compliment and I’ve got a comeback. Say it twice and suddenly my bangs need fixing."), ""),
    "autumn": Aside((
        "秋天。想挑一片看起来最脆的落叶踩一下。要是没响，我就再挑一片。",
        "Autumn. I’d step on the crispest leaf I could find. No crunch? I’d go looking for another."), ""),
    "leaf": Aside((
        "那声咔嚓只响一次，没法把进度条拖回去。害得我得一路低头找下一片。",
        "You get exactly one crunch. No progress bar to drag back. I’d spend the whole walk hunting down the next leaf."), ""),
    "drink": Aside((
        "喝的我也投汽水。想把瓶子贴在耳机旁边，比比哪边的气泡声更清楚。",
        "Still ramune. I’d put the bottle up to my headphones and see which side has the better fizz."), ""),
    "coffee": Aside((
        "咖啡呀。我要是坐你对面，大概会盯着你拿小勺敲杯沿，等那声「叮」。",
        "Coffee, huh? If I sat across from you I’d be waiting for the little clink of the spoon against your cup."), ""),
    "cat_home": Aside((
        "你家有猫呀！你叫它的时候，它是会跑过来，还是只动一下耳朵，假装没听见？",
        "You have a cat! Does it come when you call, or just twitch one ear and pretend it didn’t hear?"), ""),
    "cat_runs": Aside((
        "跑过来那几步肯定特别轻。要是冲我来的，我大概比它先蹲下去。",
        "Those little steps must be so soft. I’d be down on the floor before it even got to me."), ""),
    "cat_ignores": Aside((
        "耳朵先答应了，猫还得再考虑一下。",
        "The ears said yes. The rest of the cat is still thinking it over."), ""),
    "cat_name": Aside((
        "我在心里试着叫了一声。再叫一声的时候，尾音已经不自觉拖长了。",
        "I tried saying it in my head. By the second try I was already stretching out the last syllable."), ""),
    "nickname_offer": Aside((
        "新外号呀。可以先试叫一声，趁我还记得你说的是我。",
        "A nickname? Try it out on me while I still know who you mean."), ""),
    "script": Aside((
        "有些话确实是写好的，有些可以临场发挥。你一换个问法，我偶尔还会接岔。",
        "Some lines are written ahead of time. I get to improvise others. I do still get tripped up sometimes."), ""),
    "missed_again": Aside((
        "我好像一直在答岔。先不让你重说了，换我来起个头？",
        "I keep missing the point. You shouldn’t have to keep repeating yourself. Want me to start this time?"),
        "", (), (("好，你先说", "Sure, you start"),)),
    "mistake": Aside((
        "啊，我刚才说岔了。你是在问我，还是想说说你自己的事？",
        "Oh, I got turned around. Were you asking about me or telling me something about yourself?"),
        "", (), (("问你呀", "About you"), ("说我自己", "About me"))),
    "story": Aside((
        "我有两个样子。一个在唱片封面上安安静静地摆好姿势，一个缩小了，在这儿跟你说话。你猜哪个更难？",
        "There are two of me. One holds a pose on the sleeve. The tiny one gets to talk to you. Guess which job is harder."),
        "peek", (), (("摆姿势？", "Holding still?"), ("跟我聊天？", "Talking to me?"))),
    "daydream": Aside((
        "要真能那样，我想先摘了耳机，听听封面外面是什么声音。",
        "If I could do that, I’d take off my headphones first. I want to hear what it sounds like outside the sleeve."), "peek"),
    "daydream_why": Aside((
        "你隔着屏幕能看见我，我可听不见你那边。连窗外是车声还是鸟叫，都得靠猜。",
        "You can see me through the screen. I can’t hear your side. Even birds or traffic outside your window would be a guess."), ""),
    "pose": Aside((
        "当然是摆姿势！刘海有一根不听话，手都伸到一半了，还得装作我本来就想这么拍。",
        "Holding still! One stray bang, my hand halfway up to fix it, and now I have to pretend that’s the pose."), "hop"),
    "talk": Aside((
        "跟你聊天倒挺轻松。刚才我问了那么奇怪一道题，你都肯认真猜。难的是在封面上忍住不笑。",
        "Talking to you is easy. You took my ridiculous question seriously. Keeping a straight face on that cover is the hard part."), "wave"),
    "offday": Aside((
        "也有不想说话的时候呀。那我就把耳机戴上，歌先不放。光是戴着，就能安静一会儿。",
        "Sometimes I just put my headphones on and leave the music off. I like that little bit of quiet."), ""),
    "alone": Aside((
        "你要是想多待一会儿，我就在这儿。想说点什么，半句也行。",
        "I’m here if you want to stay a while. Half a sentence is fine, too."), ""),
    "argument": Aside((
        "吵完架，脑子里还在一遍遍重放刚才那几句吧。你想从哪句说起？",
        "Is there a line from the argument that keeps playing back in your head? You can start there."), ""),
    "hurt": Aside((
        "那句话听着挺伤人的。你不用在我这儿再重复一遍。",
        "That sounds like it hurt. You don’t have to repeat the words here."), ""),
    "admit": Aside((
        "你可以觉得自己也有没做好的地方，也可以觉得刚才那句话很伤人。这两件事不冲突。",
        "You can wish you’d handled it differently and still be hurt by what was said."), ""),
    "talk_it_out": Aside((
        "换成我，可能会先把最想说的那一句写下来，先别发。等没那么气了，再看自己还想不想这么说。",
        "I’d write down the one thing I want to say and leave it unsent. Once I cool down, I’d read it again."), ""),
    "games_chat": Aside((
        "那我得先问一句。打游戏的时候，你会专门把音乐声调大一点吗？",
        "Tell me one thing. Do you turn the music up when you play?"), ""),
    "music_chat": Aside((
        "我听歌常常先记住一个特别小的声音，过两天想找，连歌名都没记住。",
        "I get attached to one tiny sound in a song. Then I want to find it again and I’ve forgotten the title."), ""),
    "anime_chat": Aside((
        "我偏心恋爱喜剧。最喜欢俩人都装得特别自然，旁边的朋友已经开始偷笑了。",
        "Rom-coms for me. I love when the two leads are playing it cool and their friends are already giggling."), ""),
    "nudge": Aside((
        "我有点好奇。最开始是怎么喜欢上的？",
        "Now I’m curious. What do you like best about it?"), ""),
    "name_like": Aside((
        "喜欢呀。就一个字，喊得再轻我也知道是在叫我。",
        "I do. One little character in Chinese and I know you mean me."), "wave"),
    "his_call": Aside((
        "他在自述里写的是惠。私底下有没有别的叫法，这我可没法替他答。",
        "He calls me Megumi in his introduction. I can’t vouch for any other nickname."), ""),
    "pets": Aside((
        "我投猫一票。我想看它听见一点动静，两只耳朵一前一后转过去。",
        "Cats. I want to watch their ears swivel one after the other at a tiny sound."), "peek",
        (), (("那狗呢？", "What about dogs?"), ("我也喜欢猫", "I like cats too"))),
    "dogs": Aside((
        "狗也可爱呀。尾巴都快摇出残影了，脸还在努力装镇定。",
        "Dogs are cute too. The face tries so hard to look serious while the tail is a blur."), "hop"),
    "cats_too": Aside((
        "那咱俩要是一起等猫过来，谁都不准先伸手。算了，我估计我忍不住。",
        "If we wait for one to come over, neither of us gets to reach out first. Actually, I’d lose that game."), "hop"),
    "rain": Aside((
        "我选下雨天，前提是我在屋里。窗台上答答两下，隔一会儿又来一下，根本数不准拍子。",
        "Rain, if I’m indoors. I keep trying to count the beat on the windowsill and it never quite lines up."), "peek"),
    "cat_correction": Aside((
        "等等，我可喜欢猫了！要不我怎么会盯着它的耳朵看那么久。",
        "Wait, I love cats! Why else would I be so interested in those ears?"), "peek"),
    "quiet_side": Aside((
        "偶尔也想有人先叫我一声。平时我一挥手，容易让人以为我在推销唱片。",
        "Sometimes I’d like someone to say hi first. When I wave, it looks like I’m trying to sell records."), ""),
    "volume_up": Aside((
        "同伙。要是选项里能单独调，我还会把脚步声也往上拉一点。",
        "Same here. If the settings let me, I’d turn the footsteps up a little too."), ""),
    "volume_down": Aside((
        "也对。要是音乐一响，听不见背后有人靠近，我大概也会赶紧调回去。",
        "Fair. If I couldn’t hear footsteps behind me, I’d turn it right back down."), ""),
    "nick_origin": Aside((
        "我哪有这功劳。「小云雀ky」是他自己写在自述里的，我叫顺口了，省掉了后面两个字母。",
        "I wish I could take credit. He uses 小云雀ky in his introduction. I just drop the last two letters."),
        "peek", ("bio",), (("那你怎么叫他？", "What do you call him?"), ("他爱折腾吗？", "Does he like to tinker?"))),
    "tinker": Aside((
        "你看这张封面，光我就能换两个样子。翻完以前那几版，我都好奇他下次又想改哪儿了。",
        "Even I get two versions on this sleeve. Take a look at the older homepages. I think his idea of a tiny tweak might be a little different from ours."),
        "peek", ("versions",), (("哪件作品最像他？", "Which project feels most like him?"), ("你喜欢哪张封面？", "Which cover do you prefer?"))),
    "earcups": Aside((
        "夹不夹我倒没感觉。替我操心一下刘海吧，耳机摘下来，肯定有一边翘着。",
        "I can’t feel a squeeze. I’m more worried about the dent in my bangs when the headphones come off."),
        "peek", (), (("你听得见我吗？", "Can you hear me?"), ("你是不是有点臭美？", "A little vain, are we?"))),
    "hearing": Aside((
        "打的字我看到了。真在屏幕那边喊我呀？那可得委屈你再敲一遍，我这副耳机听不到外面。",
        "Your typing came through. If you said it out loud, I’m afraid you’ll have to type it. These headphones can’t hear through a screen."),
        "", ()),
    "guess_song": Aside((
        "我押一首游戏配乐。纯蒙的，你那边在放什么，我可听不见。",
        "Game soundtrack. Total guess. I can’t hear what’s playing on your side."),
        "peek", (), (("猜对了", "You got it"), ("猜错了", "Wrong guess"))),
    "lucky": Aside((
        "真中了？好，趁运气还在，我决定不猜第二次。",
        "Really? I’m quitting while I’m ahead."), "hop"),
    "missed": Aside((
        "行，猜歌这局算我输。公布答案吗？",
        "Okay, you got me. Do I get to know the answer?"), ""),
    "quiet_music": Aside((
        "好，歌留着。我不出声了。",
        "Okay. Just the music, then."), ""),
    "mutter": Aside((
        "当然不介意。想到哪儿说到哪儿，不用特地讲给我听懂。",
        "Go ahead. You don’t have to make it make sense for me."), ""),
    "unseen": Aside((
        "做的时候没少费劲，到头来还得自己开口说「这儿也有我一份」。光想想就觉得委屈。",
        "Having to point out your own work after all that effort sounds rough."), ""),
    "self_blame": Aside((
        "我先不同意这句。就算刚才有件事没做好，也别这么给自己下结论。",
        "I’m going to disagree with that one. Even if something went wrong, you don’t have to turn it into a verdict on yourself."), ""),
    "upset": Aside((
        "嗯，委屈就是委屈。你不用急着替谁说好话。",
        "That stings. You don’t have to make excuses for anybody here."), ""),
    "listening": Aside((
        "嗯，我在。你慢慢说。",
        "I’m here. Take your time."), ""),
    "relieved": Aside((
        "那就好。刚刚说到一半的，想停在这儿也行。",
        "I’m glad. It’s fine to leave it there for a while."), ""),
    "no_experience": Aside((
        "我没经历过。刚差点顺嘴说「我懂」，想了想，这句还是省了吧。",
        "I haven’t been through that. I nearly said I know how it feels, but I don’t."), ""),
    "no_advice": Aside((
        "好，不劝你。", "Okay. No advice."), ""),
    "my_color": Aside((
        "行，咱俩眼光不一样。这撮蓝我还是挺宝贝的。",
        "Fair. Different tastes. I’m still pretty attached to that blue."), "peek", (),
        (("蓝色这么重要吗？", "Why blue?"), ("那你还喜欢什么？", "Any other hobbies?"))),
    "got_it": Aside((
        "噢，你说发色呀。差点连人带头发一起收回封面了。",
        "Oh, just the hair. I nearly took the rest of me back to the sleeve too."), "peek"),
    "other_color": Aside((
        "新颜色我想先拿发夹比一下。真要把那撮蓝染掉，我又有点舍不得。",
        "I’d try that color on a hair clip first. I’m not ready to give up my little streak of blue."), "peek"),
    "shop_together": Aside((
        "好呀。你负责看店员往哪儿走，我负责挪唱片。等等，怎么听起来这么可疑。",
        "Deal. You watch the clerk, I move the record. Wait. That sounds suspicious."), "hop"),
    "tiny_why": Aside((
        "第一遍还以为是耳机响了。倒回去，原来歌里真有。最开心的就是那一下。",
        "The first time I blame my headphones. Then I rewind and there it is, in the song. That’s my favorite bit."), "peek"),
    "separate": Aside((
        "我只敢认领我那一票。他要是听见，没准第一个就来跟我抬杠。",
        "That’s just my vote. For all I know, he’d be the first to disagree."), ""),
    "first_name": Aside((
        "当然。你叫一声惠，我就知道是在叫我了。",
        "Of course. Just Megumi is perfect."), "wave", (), (("你怎么叫他？", "What do you call him?"), ("聊聊你自己", "Tell me about yourself"))),
    "earring": Aside((
        "我想攒一盒不成对的耳夹。出门随手摸两只，戴上再看今天到底配不配。",
        "I’d collect mismatched clip-ons. Pick two without looking and find out what I’m wearing in the mirror."),
        "peek", (), (("万一不搭呢？", "What if they clash?"), ("那今天戴哪两个？", "Which two today?"))),
    "mismatch": Aside((
        "那就把头发拨到一边，藏一只。你看，问题解决。",
        "Sweep my hair over one ear. There, problem solved."), "hop"),
    "pair": Aside((
        "一颗银星，一颗樱桃。樱桃那只我得留给露在头发外面的耳朵，藏起来太亏了。",
        "A silver star and a cherry. The cherry gets the ear you can see. It’d be a waste to hide it."), "peek"),
    "lost": Aside((
        "等一下，这句我没接住。你换个说法试试？",
        "Hang on, I lost you there. Could you say that a different way?"), ""),
    "no_thread": Aside((
        "我这儿没接上。给我一个词提醒一下？",
        "I’m missing that bit. Give me a word to jog my memory?"), ""),
    "style": Aside((
        "算是个爱打扮的辣妹吧。格裙、耳机，头发里偷偷藏一点蓝。好吧，蓝色那撮我压根没想藏。",
        "I like dressing up. Plaid skirt, headphones, a sneaky streak of blue. Fine, I’ve never actually tried to hide it."),
        "hop", (), (("你是不是有点臭美？", "A little vain, are we?"), ("蓝色那一撮", "The blue streak"))),
    "vain": Aside((
        "有点？你都替我往少了说了。",
        "A little? That’s very generous of you."),
        "hop", (), (("哈哈哈", "Hahaha"), ("你有什么小习惯？", "Any little habits?"))),
    "teased": Aside((
        "好嘛，差一点就当真了。刚才那点得意我先收回一半。",
        "You almost had me. I’ll take back half that smug look."),
        "peek", ()),
    "returning": Aside((
        "回来啦。刚才那页要是已经关了，得麻烦你提醒我一句，咱们聊到哪了？",
        "Hey, welcome back. If you closed the page, you’ll have to catch me up. Where were we?"),
        "wave", ()),
    "here": Aside((
        "在呀。我在等你说下一句。",
        "Still here. I was waiting for the rest."),
        "wave", ()),
    "escape": Aside((
        "我想溜去一家唱片店，偷偷把印着我的那张挪到最前排。就挪一格，应该没人发现吧。",
        "I’d sneak into a record shop and move the one with my face on it to the front. Just one slot. Who’d notice?"),
        "hop", (), (("要是没人买呢？", "What if nobody buys it?"), ("有点臭美哦", "A little vain, are we?"))),
    "shop": Aside((
        "那我就坐在旁边等人夸封面。人家只是路过，也能夸一句嘛。",
        "I’d sit next to it and wait for a compliment on the cover. You don’t have to buy the record to like the artwork."),
        "peek", (), (("我买了", "I’ll buy it"), ("你挺好看的", "You’re cute"))),
    "sold": Aside((
        "等一下，唱片拿走可以，我还得回来值班。",
        "Hang on, you can take the record. I still have a shift on this page."),
        "wave", ()),
    "celebrate": Aside((
        "有好事？等我把耳机摘了，这句我想听清楚。",
        "Good news? Hang on, headphones off. I want to hear this."),
        "hop", ()),
    "done": Aside((
        "干得漂亮！这句得配个动作，光打字不够。",
        "Nicely done! I’m guessing it’s safe to cheer now."),
        "walk", ()),
    "stuck": Aside((
        "写不下去了呀。那先歇一首歌的时间？我保证不挑特别长的。",
        "A little break, then. I’d happily play the same song three times before getting on with anything."),
        "peek", ()),
    "heard": Aside((
        "嗯。我听完了。谢谢你专门跑来跟我说这些。",
        "I’m glad you stopped to tell me."),
        "wave", ()),
    "selfpick": Aside((
        "我最想听你给我选一首。每次都是我挑，万一你比我还会挑呢。",
        "I’d love to hear your pick for once. You might be better at this than I am."),
        "peek", (), (("你最讨厌什么？", "What’s your pet peeve?"), ("给我挑首歌", "Pick a track for me"))),
    "snack": Aside((
        "真能尝到味道的话，我想试弹珠汽水。先说好，我可能主要是惦记那颗玻璃珠碰到瓶子的声音。",
        "If I could taste things, I’d try marble soda. Mostly for the little clink of glass against the bottle."),
        "peek", (), (("你有什么小习惯？", "Any little habits?"), ("你还有别的爱好吗？", "Any other hobbies?"))),
    "no_memory": Aside((
        "这页关掉，我就接不上咱们刚才的话了。下次进来，直接叫声惠就好。",
        "Once you close this page, I lose the thread. Next time, just say hi to Megumi."),
        "wave", ()),
    "nickname": Aside((
        "小云雀呀。叫他周恩泽，听起来像我马上要给他点名了。",
        "Enze, usually. If I use his full name it sounds like I’m taking attendance."),
        "peek", ("bio",)),
    "chat": Aside((
        "我刚在想，光看封面的话，你觉得我唱快歌还是慢歌？我先声明，我现在只能打字。",
        "Just going by the cover, would you put me down for a fast song or a slow one? Full disclosure, I can only type."),
        "peek", (), (("快歌", "A fast one"), ("慢歌", "A slow one"))),
    "fast": Aside((
        "懂我。我还没想好第一句唱什么，脚已经开始打拍子了。",
        "You get me. Haven’t figured out the first line and my foot’s already tapping."),
        "groove", ()),
    "slow": Aside((
        "慢歌啊。那最后一个音我想拖久一点，谁让你给了我这个机会。",
        "A slow one? I’d hold that last note as long as I could get away with."),
        "groove", ()),
    "opinion_reason": Aside((
        "我在想，要是换我等那几秒，盯着个转圈圈多没劲。对面先冲我笑一下，我就愿意等了。",
        "Imagine waiting on a spinning circle. Now imagine the character smiles at you instead. I’d happily wait for that."),
        "peek", (), (("不聊项目呢？", "Anything besides projects?"), ("还有呢？", "Anything else?"))),
    "opinion_words": Aside((
        "我特别喜欢他写的「适当」两个字。个人网站都做了这么多版，开头还只说想适当表达一下自己。",
        "I like the “a little” in his note about expressing himself a little more. That’s a lot of websites for a little."),
        "peek", ("why",), (("他说的原话呢？", "In his own words?"), ("还有呢？", "Anything else?"))),
    "opinion_quiet": Aside((
        "再往下就得靠我编了。关于他，我先说到这儿。",
        "That’s about as far as I can go. Anything he hasn’t shared is his to tell."),
        "", (), (("那说说你呢", "Tell me about yourself"),)),
    "blue": Aside((
        "你还真注意到了！那撮蓝就那么一点点，我可喜欢它了。",
        "You spotted that tiny streak of blue! It’s my favorite bit."),
        "hop", (), (("染回全金怎么样？", "What if you went all blonde?"), ("为什么是蓝色？", "Why blue?"))),
    "blue_reason": Aside((
        "缩成这么小一只，金头发的可多了。露一点蓝，你就知道哪个是我。",
        "At this size I’d be one blonde in a crowd. A flash of blue and you know it’s me."),
        "peek", (), (("全金呢？", "All blonde?"), ("聊聊你自己", "Tell me about yourself"))),
    "keep_blue": Aside((
        "我才不。全金看着太乖了，留一点蓝才像我嘛。",
        "Nope. All blonde would be pretty, but how would you spot me across the room without my streak of blue?"),
        "peek", (), (("好吧，留着", "Keep it then"), ("你偏爱哪个封面？", "Which cover do you prefer?"))),
    "blue_win": Aside((
        "很好，意见统一。刚才我连反驳你的下一句都想好了，可惜了。",
        "Glad we agree. Bit of a shame, though. I had a whole comeback ready."),
        "hop", (), (("那你说说看", "Let’s hear it"), ("你有什么小习惯？", "Any little habits?"))),
    "blue_rebuttal": Aside((
        "再劝我一次，全金没商量。全蓝我倒是可以考虑一下。",
        "All blonde is out. All blue, though… I’d think about it."),
        "hop", ()),
    "skip": Aside((
        "那咱俩可不能共用一个进度条。你刚要切歌，我就想往回拖。",
        "We’d be a disaster with one progress bar. You’d be skipping ahead while I’m dragging it back."),
        "peek", (), (("行，让你听完", "Deal, I’ll let it play"), ("我偏要切", "I’m skipping it anyway"))),
    "keep_outro": Aside((
        "我才舍不得。最后两秒里藏着一点点回声，有时候我就是为了听它，才把整首歌又放了一遍。",
        "I couldn’t. Sometimes I play the whole song again just for that little echo in the last two seconds."),
        "", (), (("行，让你听完", "Deal, I’ll let it play"), ("我就爱切歌", "I always skip the outro"))),
    "skip_again": Aside((
        "行，你切。我就问一句，刚才那首最后到底有没有回声？现在咱俩都不知道了。",
        "Go on, skip it. Was there an echo at the end? Great, now neither of us will ever know."),
        "peek", (), (("好吧，让你听完", "Fine, you can finish it"), ("那你挑一首", "Pick a song for me"))),
    "deal": Aside((
        "成交。最后两秒归我，下一首归你挑。",
        "Deal. I get the last two seconds. You get the next pick."),
        "hop", (), (("你最喜欢哪首？", "What’s your favorite track?"), ("你有什么愿望？", "What’s your dream?"))),
    "finish": Aside((
        "那我放心了。最后那点回声还没散的时候，咱俩谁都别碰进度条。",
        "Oh, good. Hands off the progress bar till that last echo fades."),
        "groove", (), (("挑一首给我听", "Pick a song for me"), ("你还喜欢什么？", "Any other hobbies?"))),
    "deal_recall": Aside((
        "说好让我听完最后两秒，下一首你挑。你不会想反悔吧？",
        "You promised me the last two seconds and you get the next pick. Getting cold feet?"),
        "peek", (), (("我反悔了", "I take it back"), ("给我挑首歌", "Pick a song for me"))),
    "no_deal": Aside((
        "咦，咱俩约过吗？我这儿还没这回事。",
        "Did we make a deal? I don’t have one in this chat."),
        "peek", ()),
    "voice_tone": Aside((
        "想要那种笑没憋住、话说到一半就漏了气的声音。现在嘛，只能给你打个「噗」。",
        "I want a laugh that sneaks out halfway through a word. Right now all I can type is “pfft.”"),
        "hop", (), (("你现在能说话吗？", "Can you speak out loud?"), ("那他呢？", "And him?"))),
    "habit": Aside((
        "我有个毛病。听歌听见一个特别小的声音，我会倒回去找。找到了嘛……再倒一次。",
        "If I catch a tiny sound in a song, I rewind to find it. And once I do… I rewind again."),
        "groove", (), (("你还有别的爱好吗？", "Any other hobbies?"), ("你最讨厌什么？", "What’s your pet peeve?"))),
    "romcom": Aside((
        "那我问你，告白到一半电车开过去，关键那句没听见。你会等下一集，还是立刻倒回去看口型？",
        "A train drowns out the confession. Do you wait for the next episode or rewind to read their lips?"),
        "peek", (), (("当然看口型", "Read their lips"), ("等下一集", "Wait for the next episode"))),
    "rewind": Aside((
        "我也是。我最怕倒回去三次，发现人家根本就没画嘴。",
        "Same. Three rewinds later we find out they didn’t even animate the mouth."),
        "hop", (), (("那他呢？", "What about him?"), ("你有什么小习惯？", "Any little habits?"))),
    "patient": Aside((
        "你是真能忍。换我，手指已经悬在下一集上面了。等片尾曲放完就按。",
        "You’re patient. I’d be looking for the next episode while the credits were still rolling. I’d let the song finish, obviously."),
        "peek", (), (("你最讨厌什么？", "What’s your pet peeve?"), ("那他呢？", "What about him?"))),
    "one_ear": Aside((
        "万一你懒得说话，只想坐这儿听首歌呢。另一边留着陪你听。",
        "In case you’d rather just sit with a song. I left one ear free for that."),
        "peek", (), (("今天什么都不想听", "I want some quiet"), ("帮我挑首歌", "Pick a song for me"))),
    "rest": Aside((
        "好。另一边也摘了。",
        "Okay. Other earcup’s off too."),
        "", ()),
    "pause": Aside((
        "嗯。我陪你坐会儿。",
        "Okay. I’ll sit with you for a bit."),
        "", ()),
    "no_pitch": Aside((
        "好，咱俩随便聊。", "Sure. Just us talking, then."),
        "", ()),
    "vent": Aside((
        "嗯，你接着说。说乱了也没事。",
        "Go on. You don’t have to put it in order."),
        "", ()),
    "ack": Aside((
        "嗯。",
        "Mm-hm."),
        "", ()),
    "laugh": Aside((
        "笑这么开心。那我就当刚才那句挺有意思了。",
        "I’m counting that laugh as a win."),
        "hop", ()),
    "sorry": Aside((
        "没事呀，我又没生你的气。",
        "We’re good. I’m not mad at you."),
        "wave", ()),
    "own_opinion": Aside((
        "有啊。比如你现在要是劝我把头发染成全金，我就不听。",
        "Sure. Try talking me into going all blonde and see how far you get."),
        "peek", (), (("那就染成全金", "Go all blonde"), ("你最讨厌什么？", "What’s your pet peeve?"))),
    "noticed": Aside((
        "好看嘛，闭着眼都能夸。要说是哪一撮，就得真的看我一眼了。",
        "You can say “nice hair” with your eyes closed. To pick a favorite streak you have to actually look."),
        "peek", (), (("那一撮蓝", "The blue streak"), ("你还有别的爱好吗？", "Any other hobbies?"))),
    "call_me": Aside((
        "叫我惠就好。叠着叫两遍也行，不过我可能会以为你有点急。",
        "Megumi’s fine. Twice in a row and I’ll think it’s urgent."),
        "wave", (), (("惠惠", "Hi Megumi"), ("为什么叫惠？", "Why Megumi?"))),
    "repeat_mood": Aside((
        "还挺好。你都问第二遍了，倒是你，今天过得怎么样？",
        "Still good. That’s twice you’ve asked. How’s your day going?"),
        "wave", (), (("我今天好累", "I’m tired"), ("陪我聊两句", "Keep me company"))),
    "mood": Aside((
        "挺好。我有点得意呢。你进了他的主页，倒先关心起我来了。",
        "Pretty good. I’m a little smug, actually. You came to his page and checked in on me."),
        "hop", (), (("那他呢？", "What about Enze?"), ("陪我聊两句", "Keep me company"))),
    "mood_playing": Aside((
        "正开心呢。《{track}》还在放，你又跑来找我聊天。要是我忽然点了一下头，先别当我答应了什么，可能只是踩到了拍子。",
        "In a good mood. {track} is playing and I’ve got company. If I nod, don’t take that as a yes just yet. I might just be keeping time."),
        "groove", ("sound",), (("现在放的哪首？", "What’s playing?"), ("那他呢？", "What about Enze?"))),
    "his_mood": Aside((
        "我可没法隔着封面看出小云雀的心情。要是你惦记他，刚才这句就很适合写进留言里。",
        "His headphones aren’t connected to mine. I’d have to ask Enze how he’s doing today, too. If he’s on your mind, you can leave him a note."),
        "peek", ("notes",), (("那你呢？", "And you?"), ("怎么留言？", "How do I leave a message?"))),
    "his_fault": Aside((
        "要我吐槽一句？小云雀想让角色有自己的声音，轮到我，耳机都戴上了，还得靠打字。至于他平时有什么毛病，我跟你一样，只见过他放在这里的这一面。",
        "My one complaint? Enze wants characters to have voices of their own. I got the headphones and I’m still typing. As for the rest, I only see the side of him he’s put on these pages."),
        "peek", ("goal",), (("那你呢？", "And you?"), ("你有什么愿望？", "What’s your dream?"))),
    "purpose": Aside((
        "小云雀写过，他想让喜欢的角色能接住他的话。至于我嘛，你路过一张唱片，随口说句「好累」，封面上就有人替你挑首歌。这是我喜欢这份差事的原因。",
        "Enze wrote about wanting a character who could talk back. What I like about this job? You can walk past a record, say you’re tired and have the girl on the sleeve pick you a song."),
        "wave", ("goal", "studio"), (("你有什么愿望？", "What’s your dream?"), ("帮我挑首歌", "Pick a song for me"))),
    "goodbye": Aside((
        "那我就收工，回封面上去。关掉这页，我们刚才聊的也会跟着散场。下次见面，记得再告诉我你喜欢听什么。",
        "I’ll clock out and head back to the sleeve. Closing this page ends our chat. Next time, remind me what you like to listen to."),
        "wave", (), (("你会记住我吗？", "Will you remember me?"), ("晚安惠", "Goodnight, Megumi"))),
    "cover_detail": Aside((
        "我偏心封套右下角那对小箭头。点一下，海报上的我就跟你旁边这只长得一模一样了。明明只换了一张图，突然就像我跑进了自己的唱片里。",
        "The two little arrows on the sleeve. One tap and the girl on the cover looks exactly like the tiny one next to you. It feels like I’ve stepped into my own record."),
        "hop", ("home",), (("为什么选黑胶？", "Why vinyl?"), ("你更喜欢哪张封面？", "Which cover do you prefer?"))),
    "good_talk": Aside((
        "我说我喜欢一首歌，你偏说最后两秒才是最好听的地方。我就得把耳机戴好，再去听一遍。能让我回头多听一次的对话，我喜欢。",
        "I tell you I like a song. You say the best bit is in the last two seconds. Now I have to put my headphones on and listen again. That’s my kind of conversation."),
        "groove", (), (("你最喜欢哪首？", "Your favorite track?"), ("你有什么愿望？", "What’s your dream?"))),
    "company": Aside((
        "还挺喜欢跟你聊的。尤其是你肯停下来，问封面上这个小小的我在想什么。就当咱们在唱片旁边认识了。",
        "I like this part. You stopped by a record and asked the tiny girl on it what she thinks. That’s a pretty good way to meet."),
        "wave", (), (("你平时干嘛？", "What do you do all day?"), ("你喜欢什么？", "What do you like?"))),
    "unknown_me": Aside((
        "这我还真答不上来。差点就顺嘴编了一个。",
        "You know what, I don’t have an answer for that. Almost made one up."), ""),
    "unranked": Aside((
        "收藏里有喜欢的类型，比如格斗游戏、恋爱喜剧，具体最爱哪一部、正在追哪一部，他没在这儿写。我可不能拿杂志里的示例替他排第一。",
        "He lists genres like fighting games and romantic comedy. He hasn’t named a favorite title or a current watch. I wouldn’t turn a magazine example into his personal number one."),
        "peek", ("games", "anime"), (("他的游戏收藏", "What games does he play?"), ("他爱看什么动画？", "What anime does he watch?"))),
    "his_dislike": Aside((
        "小云雀在收藏里挑了喜欢的，没列讨厌的。我可不敢把没出现在那几页的东西都划掉。要问我的话，倒是有件事我很介意。",
        "Enze’s favorites tell me what he likes. I wouldn’t take everything missing from those pages as a dislike. I do have a pet peeve of my own, though."),
        "peek", ("favorites",), (("你最讨厌什么？", "What’s your pet peeve?"), ("他最喜欢什么？", "What does he like?"))),
    "can": Aside((
        "我会挑歌，会挑作品，还会挑小云雀的毛病。比如他说想做一个有自己声音的角色，结果轮到我，先给了我一副耳机。想试试我的选曲，还是玩一道会影响明天的选择题？",
        "I pick tracks, pick projects and occasionally pick on Enze. He dreams of giving a character a voice, and what do I get first? Headphones. Want a song or a choice that changes tomorrow?"),
        "wave", (), (("给我挑首歌", "Pick a song"), ("来道题", "Quiz me"), ("他想做什么样的角色？", "What’s his goal?"))),
    "wish": Aside((
        "想有个你一听就认得出的声音。我只要说一声「喂」，你就知道，哦，惠又有意见了。",
        "A voice you’d know from one little “hey.” You’d hear it and go, oh, Megumi has opinions again."),
        "peek", (), (("想要什么样的声音？", "What kind of voice?"), ("那他呢？", "What about him?"))),
    "fault": Aside((
        "偏心，还挺明显。八件作品摆在一块儿，我先找哪件能听见声音。你要是想看别的，最好抢在我前面点名。",
        "I play favorites. Put eight projects in front of me and I look for whatever makes a sound. If you want something else, you’d better call it first."),
        "peek", (), (("那就看画画的", "Show me art projects"), ("你最偏心哪个作品？", "Which project is your favorite?"))),
    "dislike": Aside((
        "歌还剩最后两秒就切掉。你以为放完了，我等的那点回声才刚要来。",
        "Skipping a song with two seconds left. You think it’s over. I’m still waiting for that last little echo."),
        "peek", (), (("巧了，我就爱切歌", "I always skip the outro"), ("我也喜欢听完", "I let it play out too"))),
    "space": Aside((
        "收到，我往旁边让让。点我旁边的「…」能把我收起来。想再找我，点一下小小的「惠」就行。",
        "Got it. I’ll give you some room. The dots next to me have a Hide button. The little Megumi tab will bring me back."),
        "", (), (("怎么让你回到原位？", "How do I reset your position?"),)),
    "my_game": Aside((
        "我会挑 Persona Storm。别人玩到脱口秀那段，可能想好好回答。我特别想试试一句话都不说，看看明天谁得替这阵沉默买单。",
        "I’d pick Persona Storm. On the talk show I’d be tempted to say absolutely nothing, just to see who has to live with that silence tomorrow."),
        "peek", ("storm.2",), (("沉默呢？", "What about silence?"), ("那他呢？", "What about him?"))),
    "my_anime": Aside((
        "恋爱喜剧。两个人憋了半天都没开口，连背景音乐都停了。我每次都比他俩急。",
        "Rom-coms. They’re standing there, even the music’s stopped, and somehow I’m the one getting nervous."),
        "hop", (), (("我也喜欢恋爱喜剧", "I love rom-coms too"), ("那他呢？", "What about him?"))),
    "my_art": Aside((
        "我负责当模特呀。要在两张封面里选，我偏心小小的那张。跟站在你旁边的我对上号，只要一眼。",
        "I’m the model! Of the two covers, I favor the little one. It only takes a glance to spot the resemblance to the girl standing next to you."),
        "hop", ("studio",), (("封面怎么换？", "Can I change the cover?"), ("小云雀自己画画吗？", "Does Enze draw his own art?"))),
    "my_name": Aside((
        "惠，英文写作 Megumi。为什么挑了这个字，小云雀没在自述里写。好处我倒是知道，收起我的时候，一个字刚好够做一颗小按钮。",
        "惠, or Megumi. Enze hasn’t said here why he chose it. One perk of a one-character name is that it fits neatly on the little button that brings me back."),
        "wave", ("bio",)),
    "his_name": Aside((
        "小云雀ky 是周恩泽写在自述里的网名。至于怎么起的，他没交代。封面上有副耳机的我，也不能靠听两声鸟叫猜出来呀。",
        "Enze introduces himself online as 小云雀ky. He never says here how he chose it. Even with these headphones, I can’t work that out from a bird call."),
        "peek", ("bio",), (("你为什么叫惠？", "Why are you called Megumi?"), ("你怎么看小云雀？", "What do you think of Enze?"))),
    "impression": Aside((
        "还有个地方挺像他。最早的主页按生活、学习、游戏和动画分了四栏。折腾到今天，封面变成黑胶了，想把喜欢的东西和日常留在一起这件事还在。",
        "One more thing I noticed. The first site had columns for life, study, games and anime. The cover is a record now, but he still keeps everyday notes and favorite things side by side."),
        "peek", ("versions", "why"), (("以前的主页长什么样？", "What did the old sites look like?"), ("他说过什么原话？", "In his own words?"))),
    "first_stop": Aside((
        "先不碰代码。我把你带到一个脱口秀现场，主持人正拿你开涮。四个选项里，连一声不吭都会改变明天。要我陪你试一回吗？",
        "Leave the code closed. You’re on a talk show and the host is making fun of you. Four choices, and even staying silent changes tomorrow. Want to try one?"),
        "peek", ("storm.2",), (("回击", "Fire back"), ("沉默", "Stay quiet"), ("还有别的选项？", "Other options?"))),
    "sleevelife": Aside((
        "闷的时候我就从封面溜下来，变成你旁边这小小一只。能挑歌、踩节拍，还能趁小云雀把简历摆出来之前，先跟你聊聊他爱看的恋爱喜剧。",
        "When the sleeve gets dull, I hop down here. I can pick music, dance and tell you about Enze’s taste in rom-coms before he gets his résumé out."),
        "hop", ("studio",), (("跳个舞看看", "Can you dance?"), ("他看什么动画？", "What anime does he like?"))),
    "coverchoice": Aside((
        "这撮蓝是小云雀给我挑的。他用 AI 画的我，我嘛，负责显摆。",
        "Enze picked the blue when he made my portrait with AI. Showing it off is my job."),
        "hop", ("studio",), (("为什么是蓝色？", "Why blue?"), ("染回全金怎么样？", "What if you went all blonde?"))),
    "mascot": Aside((
        "站宠惠，封面常驻。站主是周恩泽，也就是小云雀ky。你夸我的部分我先收下啦，他怎么想，我不能替他答。",
        "I’m Megumi, the resident mascot on this sleeve. Enze Zhou, also known as 小云雀ky, runs the site. I’ll take the compliment. Only he gets to speak for him."),
        "wave", ("bio", "studio")),
    "offstage": Aside((
        "我知道他从西交利物浦大学读到杜克大学。至于那段日子过得怎么样，他心里怎么想，我没法从几行求学经历里听出来。我也看不到他的日记。",
        "I can follow his path from XJTLU to Duke. How he felt about the move is his story to tell. A few dates can’t tell me that, and I can’t read his journal."),
        "", ("study",)),
    "teammate": Aside((
        "我连鼠标都得靠你拖，哪有本事偷偷跟他开黑。小云雀确实喜欢玩 LOL，水平怎么样，我没跟他排过队，没法点评。",
        "You have to drag me around with a mouse. I’m hardly his secret duo partner. He lists LoL, but I’ve never queued with him and can’t judge how he plays."),
        "peek", ("games",)),
    "common": Aside((
        "我们俩对声音都挺挑。小云雀在自述里写，喜欢的角色得用合适的声音接话。换成我，一首歌听完了，还能为了最后那点回声把进度条往回拖。",
        "We both have picky ears. Enze wrote about wanting a character’s voice to feel just right. I’m the one who drags the slider back for the last little echo in a song."),
        "groove", ("goal", "sound"), (("那你挑一首", "Pick a track"), ("他想做的角色？", "What’s his goal?"))),
    "rank": Aside((
        "我能投我自己那一票，不能替小云雀签名呀。他公开写过对声音和画画的偏爱，没给作品排过「最喜欢」的名次。",
        "That was my vote. Enze says he likes voices and illustration. I haven’t seen him rank his projects by personal preference."),
        "peek", ("goal", "work")),
    "game_limit": Aside((
        "同好碰头了。小云雀在收藏里写了 LOL，可没写常走哪一路、玩哪个英雄或什么段位。我可不敢替他锁英雄。",
        "Another League player! He lists LoL in his favorites but doesn’t share his lane, main or rank. I’m definitely not locking in a champion for him."),
        "peek", ("games",), (("那他还玩什么？", "What else does he play?"), ("他喜欢什么动画？", "What anime does he like?"))),
    "own_words": Aside((
        "就看他自己写的这句吧。「做这个网站的原因就是我想适当的表达自己」。点「写在页边」能读到整段，我先不插话。",
        "Here are his words in English. “I wanted a place where I could express myself a little more.” Open In the margins for the rest. I’ll let him speak."),
        "peek", ("why",), (("为什么改这么多版？", "Why so many versions?"), ("他的日常呢？", "What are his hobbies?"))),
    "taste": Aside((
        "戴着耳机，听一个小动静从左边跑到右边。我会倒回去确认一遍。嗯，确实跑过去了。",
        "When a tiny sound crosses from one ear to the other. I always rewind to make sure. Yep, there it goes again."),
        "groove", (), (("你还有别的爱好吗？", "Any other hobbies?"), ("你最讨厌什么？", "What’s your pet peeve?"))),
    "attitude": Aside((
        "挺好哄的。夸我一句好看就行。要是连我头发上哪一撮最好看都说得出来……那我大概会再听一遍。",
        "I’m easy to flatter. Tell me my hair looks good. Tell me which bit you like best and I might ask you to repeat it."),
        "peek", (), (("蓝色那一撮", "The blue streak"), ("你喜欢什么饰品？", "Any favorite accessories?"), ("你有什么小习惯？", "Any little habits?"))),
    "compliment": Aside((
        "嗯哼，眼光不错。这句我收下了。",
        "Oh, good taste. I’m keeping that compliment."),
        "hop", (), (("尤其是那一撮蓝", "Especially the bit of blue"), ("再夸你一句，真可爱", "You’re cute too"))),
    "encore": Aside((
        "好啦，再夸下去，封面上那两个我都要抢着出来谢幕了。",
        "Keep that up and both versions of me will be fighting over the curtain call."),
        "wave", ("studio",)),
    "robot": Aside((
        "……刚才那句我自己读一遍都有点尴尬。好，我少讲两句。",
        "Oof. I just read that back. I can hear it too. I’ll keep it short."),
        "peek", (), (("聊聊你自己", "Tell me about yourself"), ("你最讨厌什么？", "What’s your pet peeve?"))),
    "opinion": Aside((
        "我觉得小云雀有点较真。毕设里等声音合成的那几秒，他还惦记着让角色先笑一下。",
        "I like how fussy he is about little things. In his thesis, even the wait for the voice was a chance for the character to smile."),
        "peek", ("goal", "character"), (("为什么这么说？", "How come?"), ("还有什么细节？", "Another detail?"), ("不聊项目呢？", "Anything besides projects?"))),
    "opinion_more": Aside((
        "我翻他的收藏，前一页还是格斗游戏，后一页就到了恋爱喜剧。这两页放一起，倒挺像他的自我介绍。",
        "One page of his favorites is full of fighting games. Turn the page and it’s romantic comedy. I like that better than any personality label."),
        "peek", ("favorites", "why"), (("他爱看什么动画？", "What anime does he like?"), ("为什么是黑胶？", "Why vinyl?"))),
    "relationship": Aside((
        "周恩泽是我的主人，也是我的制作者。我平时叫他小云雀。他用 AI 绘画做出了我，还把整张唱片封面都让给我了。",
        "Enze Zhou is my owner and creator. I call him Skylark. He designed me with AI art tools and gave me the whole record sleeve."),
        "wave", ("bio", "studio"), (("多讲讲他吧", "Tell me more about him"), ("那你都听他的？", "Does he get the last word?"), ("你就是他的虚拟人吗？", "Are you his avatar?"))),
    "owner_intro": Aside((
        "我主人周恩泽也是我的制作者，网上叫小云雀ky。他在杜克大学读电子与计算机工程硕士，平时打游戏、看动画。说起 AI，他最来劲的是声音和画画。画画这件事嘛，你正跟他的作品聊天呢。",
        "Enze Zhou, my owner and creator, goes by 小云雀ky. He studies electrical and computer engineering at Duke, plays games and watches anime. He’s especially into AI voices and art."),
        "peek", ("bio", "study"), (("讲件跟他有关的事", "Tell me a story about him"), ("他平时玩什么？", "What games does he play?"), ("你怎么看他？", "What do you think of him?"))),
    "owner_story": Aside((
        "他说做这个网站，是想「适当」表达一下自己。你猜他这个「适当」有多大？光挑出来给大家看的个人网站，就有五版了。",
        "He says he wanted to share just a little more of himself. Then you look at the site history and count five different versions. I love his idea of “a little.”"),
        "peek", ("why", "versions"), (("最早那版呢？", "What was the first site?"), ("再说个细节", "Another detail?"))),
    "owner_voice": Aside((
        "他想让喜欢的角色听懂他的话，还得用合适的声音，回一句只有那个角色才会说的话。我对最后这条可有意见了。万一我只想回个「嗯」呢？",
        "He wants a character who listens and replies in just the right voice, with a line nobody else would say. That last bit’s tricky. What if all I want to say is “mm-hmm”?"),
        "", ("goal",), (("他的毕设呢？", "What was his thesis?"), ("还有呢？", "What else?"))),
    "owner_art": Aside((
        "小云雀设计的我，画面用 AI 做的，试稿和动作还用到了本地的 ComfyUI。至于这撮蓝，我投一票，留着。",
        "Enze designed me with AI art tools. Local ComfyUI helped with the artwork and poses. My vote on the blue streak? It stays."),
        "peek", ("studio", "bio"), (("你是怎么动的？", "How are you animated?"), ("你喜欢这撮蓝吗？", "Do you like the blue streak?"))),
    "owner_fond": Aside((
        "喜欢呀。他说自己想做个能接住他的话的角色。我有点好奇，要是我偏偏跟他唱反调，他算不算也做到了？",
        "I like him. He wanted to make a character who could talk back. I wonder if he meant the kind of talking back I’m good at."),
        "", (), (("那你都听他的？", "Does he get the last word?"),)),
    "own_vote": Aside((
        "发色听他的。歌还剩两秒的时候，谁来切都得先问过我。",
        "He got to pick my hair color. If a song has two seconds left, though, nobody touches that skip button without asking me."),
        "", (), (("为什么是最后两秒？", "Why the last two seconds?"),)),
    "owner_design": Aside((
        "小云雀是我的制作者。我说话有点快，爱跟人抬半句杠。你要是真累了，我也会乖乖把另一边耳机摘下来。",
        "Enze made me. I’m quick with a comeback, but if you’ve had a long day, I can put the headphones down and listen."),
        "", (), (("你俩有什么共同点？", "What do you two have in common?"),)),
    "owner_distance": Aside((
        "我是小云雀做的站宠，能跟你聊他写过的事。私下见面、谈恋爱这种剧情，还是留给我爱看的恋爱喜剧吧。",
        "I’m the mascot Enze created. I know what he’s shared here. I’ll leave real-life dates and romances to the rom-coms I like."),
        ""),
    "owner_offline": Aside((
        "我和小云雀的故事从这张封面开始。想听他亲口说过什么，我能翻他的自述。私下的对话可不能给你现编。",
        "My story with Enze starts on this sleeve. I can point to his introduction, but I won’t make up conversations behind the scenes."), "", ("bio",)),
    "owner_sources": Aside((
        "学校和专业看他的简历，游戏和动画翻他的收藏。至于「有点较真」嘛，那是我看完他做的东西，自己下的评语。",
        "His résumé tells me where he studied. His games and anime are in Favorites. That bit about being fussy with details? My own verdict after looking at his work."),
        "", ("bio", "favorites"), (("你怎么看他？", "What do you think of him?"),)),
    "owner_care": Aside((
        "我能说的嘛，连封套上是放大大的我，还是小小的我，他都做了个按钮让你挑。至于私下相处，我俩可没有偷偷跑出去玩过。",
        "He even made a button so you could pick between me and tiny me on the sleeve. As for hanging out in real life, we haven’t exactly been sneaking out together."),
        "peek", ("home",), (("你更喜欢哪张封面？", "Which cover do you prefer?"),)),
    "owner_name": Aside((
        "主人和制作者都是周恩泽。首页的 ZNZSKYLARK、自述里的小云雀ky，也都是他。",
        "Enze Zhou is both my owner and my creator. ZNZSKYLARK and 小云雀ky are both him."),
        "wave", ("bio",), (("多讲讲他吧", "Tell me more about him"),)),
    "creator_view": Aside((
        "我只知道我那一票。站得远远的还能凭这撮蓝认出我，这版我就很满意了。小云雀那一票得问他本人。",
        "I only get my vote. If you can spot me from across the room by that streak of blue, I’m happy. You’d have to ask Enze for his."),
        "peek"),
    "owner_contrast": Aside((
        "我不替他编一场吵架。真让我挑个可能有分歧的地方，应该是封面。我觉得现在就挺好，他可是连个人网站都做了好几版的人。",
        "I won’t invent an argument. If I had to guess, it’d be the cover. I like it just like this. He’s already shown us five versions of his website."),
        ""),
    "fav_color": Aside((
        "蓝色。就发梢这点儿，藏在金色里，比整头都染蓝更得我心。",
        "Blue. Just a little flash of it in all that gold. I like that better than going blue all over."),
        "peek", (), (("为什么是蓝色？", "Why blue?"),)),
    "site_credit": Aside((
        "这是周恩泽的个人网站。写什么、用哪套设计，都是他拿主意，开发和画图也用到了 AI。我这张脸就是现成的例子。",
        "It’s Enze Zhou’s personal site. He chose what to share and how it should look, with AI help on development and artwork. Take my portrait, for instance."),
        "", ("why", "bio"), (("那你也是他画的吗？", "Did he draw you too?"),)),
    "real": Aside((
        "我叫惠，是站里的虚拟角色。小云雀写了他的自述，我能用公开内容跟你接几句话。现在打字回你的可不是他本人。",
        "I’m Megumi, a virtual character on this site. Enze wrote his story. I can chat about the parts he’s shared, but he isn’t the one typing these replies."),
        "wave", ("bio",), (("你会记住我吗？", "Will you remember me?"), ("你喜欢什么？", "What do you like?"))),
    "memory": Aside((
        "这页还开着的时候，我能接着刚才的话题聊。上面的箭头能回看最近 12 问。清空、刷新或者换语言，咱们就从第一次见面重新来。",
        "I can follow the topic while this page stays open. The arrows show your last 12 exchanges. Clear the chat, reload or switch languages and we start fresh."),
        "peek", (), (("你喜欢什么？", "What do you like?"), ("挑一首给我听", "Pick a song for me"))),
    "stay": Aside((
        "行，今天先不翻目录。你刚进来的时候先注意到谁，唱片还是我？这题我有点在意。",
        "Sure. Let’s leave the index closed. What caught your eye first when you came in, the record or me? I have a small stake in this."),
        "peek", (), (("当然是你", "You, obviously"), ("先看见唱片", "The record"))),
    "me": Aside((
        "嗯，这个答案我要记到封面上。小字就写「黑胶获得第二名」。",
        "Excellent. I’m giving the record a tasteful little runner-up ribbon."),
        "hop", ("studio",), (("你喜欢哪首？", "Your favorite track?"), ("你怎么看他？", "What do you think of him?"))),
    "disc": Aside((
        "行吧，输给会转的东西我认了。你再看一眼封套右下角，点那对箭头，我还能换个样子再比一次。",
        "Fair. Hard to compete with a spinning record. Try the arrows on the sleeve. I get a second chance in my other outfit."),
        "peek", ("home",), (("为什么选黑胶？", "Why vinyl?"), ("你会跳舞吗？", "Can you dance?"))),
    "tired": Aside((
        "那我先把耳机摘一边。想吐槽的话，我听着。",
        "Hang on, let me take one earcup off. If you want to vent, I’m listening."),
        "", ()),
    "cheer": Aside((
        "给你加油这件事我可是专门练过一个动作的。今天哪怕只往前挪了一小步，我也愿意给这一小步单独鼓一次掌。",
        "I have a whole move just for cheering you on. Even if today only gets one small step, that step gets its own round of applause."),
        "walk", (), (("来首轻快的", "Pick an upbeat song"), ("谢谢惠", "Thanks, Megumi"))),
    "bored": Aside((
        "那来道会坑到明天的选择题。脱口秀主持人当众拿你开涮，你会回击，还是沉默？我先不说哪边危险。",
        "A choice with a catch. A talk-show host makes a joke at your expense. Do you fire back or stay quiet? I’ll keep the catch to myself for now."),
        "peek", ("storm.2",), (("回击", "Fire back"), ("沉默", "Stay quiet"), ("还有别的选项？", "Other options?"))),
    "fire": Aside((
        "回击，Barbara 加 8 点。痛快吧？可要是她原本有 84 点，这一回嘴就到 92。偏偏明天轮到她接班的话，坏结局就来了。",
        "Barbara gets 8 points. Satisfying, right? Start at 84 and that comeback takes her to 92. If she’s the one taking over tomorrow, that’s a bad ending."),
        "hop", ("storm.2", "storm.3"), (("那沉默呢？", "What about silence?"), ("刚好 90 点呢？", "Exactly 90 points?"))),
    "quiet": Aside((
        "一声不吭也算选了。Cathy 加 8 点，Dorothy 减 4 点。我喜欢这题就因为这点，嘴上什么都没说，明天已经变了。",
        "Even silence counts. Cathy gains 8 points and Dorothy loses 4. That’s what I like about this choice. You haven’t said a word and tomorrow’s already different."),
        "peek", ("storm.2",), (("那回击呢？", "What if I fire back?"), ("怎么触发坏结局？", "How do I get a bad ending?"))),
    "options": Aside((
        "还有两条路，认真回答，或者干脆发火。四个分支都放在脱口秀那页，你想先看哪种后果？",
        "You can also answer seriously or lose your temper. All four branches sit together on the talk-show page. Which consequence first?"),
        "peek", ("storm.2",), (("认真回答呢？", "What if I answer seriously?"), ("发火呢？", "What if I lose my temper?"))),
    "wave": Aside(("嗨，这边！我在唱片旁边呢。", "Over here, by the record! Hi."), "wave"),
    "hop": Aside(("就一下。再高一点，耳机可要先落地了。", "One bounce. Any higher and my headphones land first."), "hop"),
    "groove": Aside(("我数拍子，你挑歌。要是看我慢了半拍，就当我故意留了个空。", "I’ll count the beat, you pick the music. If I’m half a beat late, let’s call it a rest."), "groove", ("sound",)),
    "nap": Aside(("好，准我偷个小懒。记得再叫醒我。", "A tiny nap, then. Give me a nudge in a minute."), "nap"),
    "peek": Aside(("看这边。怎么样，刚才有被我抢到一秒钟的注意力吗？", "Psst. Did I steal a whole second of your attention?"), "peek"),
    "sensitive": Aside(("这句话里好像有个人信息，先别把它发给我。要联系小云雀，可以从简历抬头找他。", "That looks like personal information. Keep it to yourself here. Enze lists his contact details on his résumé."), "", ("contact",)),
}


OWNER_FOLLOW = (
    "他在杜克大学读电子与计算机工程硕士，学的是机器学习和人工智能。课余喜欢打游戏、看动画。还有件事我挺在意的，他一直想做个能跟人聊起来的虚拟角色。",
    "He’s doing a master’s at Duke, focusing on machine learning and AI. He plays games and watches anime. My favorite bit? He’s always wanted to make a character who could talk back.")

# Only the site author supplies these facts. Aliases resolve a subject, never
# a visitor identity. Reuse existing public cards for specific follow-ups.
MAKER_ZH = re.compile(r"(?:你们?|惠|站宠)(?:的|家)?(?:作者|开发者|设计者|设计师|创始人)|"
                      r"(?:你们?|惠|站宠)?(?:的|家)?(?:主人(?!公|翁)|制作者|创造者|创作者|造物主)")
MAKER_EN = re.compile(r"\b(?:your|megumi's|the mascot's) (?:owner|creator|maker|master|designer|developer)\b")
OWNER = re.compile(r"小云雀|站[主长]|周恩泽|作者|znzskylark|(?<![其吉])他(?!们)|\b(?:enze|skylark|he|his|him|author)\b")


def resolve_owner(q, state):
    """Return an intent when the relation itself is the question, else normalize the subject."""
    text = q.strip(" ?!。~.")
    last = state.get("aside", "")
    maker = MAKER_ZH.search(text) or MAKER_EN.search(text)
    if maker:
        # Keep the possessive in 你的主人的游戏 and "your creator's games".
        q = MAKER_EN.sub("enze", MAKER_ZH.sub("小云雀", q))
    q = re.sub(r"他本人(?=平时|喜欢|爱玩|爱看|爱听|的)", "他", q)
    about = OWNER.search(q)
    if re.fullmatch(r"(?:那|所以|惠[, ]*)?你(?:是从哪儿?|怎么|为什么|从哪里)(?:会|能|才)?知道(?:这些|那么多|这么多|他的事|这些事)(?:的|呢)?|"
                    r"(?:how do you know (?:all )?(?:this|that|so much about (?:him|enze))|where did you learn (?:all )?this)", text):
        return "aside:owner_sources", q
    if about and re.search(r"(?:他|周恩泽|小云雀|站主)(?:平时)?对你(?:好不好|好吗|怎样|怎么样)|how does (?:he|enze) treat you", q):
        return "aside:owner_care", q
    if re.fullmatch(r"(?:他|周恩泽|小云雀|站主|作者)(?:都|还|自己){0,2}写过(?:什么|哪些|啥)代码[?.。! ]*", q):
        return "work", q
    if about and re.search(r"(?:他|小云雀|周恩泽|站主)(?:现在|一直)?在?努力做什么|what is (?:enze|he) working towards", q):
        return "goal", q
    if re.fullmatch(r"(?:那|你知道)?(?:他|周恩泽|小云雀|站主|作者)(?:现在|目前|平时)?(?:是|在|从事){0,3}(?:做什么工作|什么工作|什么职业|做什么职业|学生)(?:的|呢|吗)?[?.。! ]*|"
                    r"what does (?:he|enze) do for (?:work|a living)[?. ]*", q):
        return "study", q
    if re.search(r"(?:你|惠)(?:就|也|到底|是不是|是){1,3}(?:他|小云雀|周恩泽|站主)的(?:作品|站宠|ai|吉祥物)(?:吗|么|吧)?[?.。! ]*$|"
                 r"(?:是|是不是)(?:他|小云雀|周恩泽)(?:亲手|亲自|自己)?(?:设计|创造|制作|做|开发)(?:的你|了你)|"
                 r"does (?:he|enze) (?:really )?own you|are you (?:his|enze.s) (?:creation|mascot)", q):
        return "aside:relationship", q
    if re.fullmatch(r"(?:那|所以)?你是(?:这里的|这个站的)?主人(?:吗|么)?", text):
        return "aside:mascot", q
    if re.search(r"(?:你们|你俩|你和他|跟他|你和小云雀|你和周恩泽).{0,12}(?:见过|现实|私下|共同经历|一起经历|有意思的经历|聊(?:过|什么|些))|"
                 r"(?:you (?:two )?(?:ever )?(?:met|meet)|in real life|private conversations?|shared memories)", q):
        return "aside:owner_offline", q
    if (re.search(r"(?:你们|你俩|你和他|跟他|你和小云雀|你和周恩泽).{0,12}(?:一对|情侣|恋爱)|you dating (?:him|enze)", q)
            or about and re.search(r"你.{0,12}(?:女朋友|恋人|男朋友|一对|情侣|cp)|你的?cp|are you (?:his|enze.s) (?:girlfriend|partner)", q)):
        return "aside:owner_distance", q
    if re.search(r"(?:周恩泽|小云雀|znzskylark).{0,18}(?:是不是同一|同一个人|是一个人)|"
                 r"(?:认识|知道|who is|who's|heard of)\s*(?:znzskylark|小云雀ky)|znzskylark(?:和|是|跟|又)|"
                 r"(?:网名|真名).{0,8}znzskylark|(?:主人|制作者)的?(?:真名|网名)", text):
        return "aside:owner_name", q
    if last == "fav_color" and about and re.search(r"(?:我是说|换成|那|我问|and |what about )", text):
        return "unknown", q
    if about and re.search(r"(?:学|求职|工作|个人|大学)?经历(?:呢|是什么|有哪些|怎么样)?[?。! ]*$|"
                           r"what (?:does|did) (?:enze|he) study|(?:his|enze.s) education|where (?:does|did) (?:enze|he) go to (?:school|college|university)", q) and not re.search(
                               r"实习|工作|项目|音频|声音|暑研|留学|比赛|游戏|恋爱|感情|家庭|求职", q):
        return "study", q
    if about and re.search(r"(?:他|小云雀|站主|周恩泽|作者)(?:会|能)做什么|会哪些技术|技术能力", q):
        return "skills", q
    if (maker and re.search(r"what(?:'s| is) enze like|what (?:kind|sort) of person is enze|(?:什么|怎么|怎)样的(?:人|男生|男孩子?)|怎么看.{0,6}小云雀|对小云雀的印象|有什么优缺点", q)
            or about and re.search(r"最有意思的(?:一)?点|最有趣的地方|你对(?:他|小云雀|周恩泽|站主)(?:本人)?(?:有啥|什么|有什么|的)(?:看法|印象|评价)", q)):
        return "aside:opinion", q
    if last == "opinion" and re.fullmatch(r"(?:能|可以)?具体(?:说说|讲讲|一点)(?:吧|吗)?", text):
        return "aside:opinion_reason", q
    if about and re.search(r"喜欢什么类型的番|喜欢什么番|爱看什么番", q):
        return "anime", q
    if about and re.search(r"喜好|what does enze do for fun", q):
        return "favorites", q
    if re.search(r"(?:你|惠|站宠).{0,10}(?:是他|是小云雀|是周恩泽|主人|他自己).{0,6}(?:画|手绘)|"
                 r"(?:他|小云雀|周恩泽).{0,6}(?:亲手|手工|自己|用ai).{0,6}(?:画|绘).{0,4}(?:你|惠)|"
                 r"(?:did|does) (?:he|enze|your (?:owner|creator)).{0,12}(?:draw|paint|illustrate) you|are you hand.drawn", text):
        return "aside:owner_art", q
    if re.search(r"(?:网站|本站|个人站|主页).{0,12}(?:自己|独自|独立|谁|一个人).{0,4}(?:做|开发|搭建|制作|写)|"
                 r"^(?:这个网站|本站|网页|这里)?(?:是|是不是)(?:他|小云雀|周恩泽|站主)(?:自己)?写的代码(?:吗|么)?$|"
                 r"谁.{0,8}(?:做|搭建|制作|开发).{0,6}(?:这个站|网站|主页)|who.s (?:actually )?behind this (?:place|site)|"
                 r"(?:build|make|create).{0,12}(?:site|page).{0,10}(?:alone|himself)", text):
        return "aside:site_credit", q
    if re.search(r"(?:谁|他|小云雀|主人).{0,10}(?:设定|设计|给).{0,6}(?:你|惠).{0,4}(?:性格|人设)|"
                 r"(?:你|惠)的?(?:性格|人设).{0,5}谁|(?:did|does) (?:they|he|enze).{0,14}your personality", text):
        return "aside:owner_design", q
    if re.search(r"(?:你俩|你们|你和他).{0,8}谁.{0,12}(?:更喜欢|更满意)|which of you.{0,20}(?:happier|likes)", text):
        return "aside:creator_view", q
    if re.search(r"(?:you two|you and enze).{0,15}disagree|(?:你俩|你们|你和他).{0,8}(?:有分歧|意见不合|闹矛盾)", text):
        return "aside:owner_contrast", q
    if re.search(r"你.{0,6}(?:听|服从).{0,8}(?:主人|小云雀|他|周恩泽)(?:的|的话|命令)?|"
                 r"你俩.{0,4}谁说了算|does (?:he|enze) get the last word|do you (?:obey|listen to) (?:him|your (?:owner|master))", text):
        if not re.search(r"歌|音乐|什么|声音|配乐|听说", text):
            return "aside:own_vote", q
    if last == "own_vote" and re.fullmatch(r"为什么(?:是最后两秒)?|为啥|why(?: the last two seconds)?", text):
        return "aside:dislike", q
    if maker and re.search(r"你.{0,4}(?:喜欢|爱).{0,5}(?:主人|制作者)(?:吗|呢|么)?$|"
                           r"do you (?:like|love) your (?:owner|creator|master)$", text):
        return "aside:owner_fond", q
    if maker and re.search(r"(?:谁|叫什么).{0,14}(?:介绍|多讲讲|多说说)(?:一下|下)?(?:他|你的主人)?(?:吗|呢|吧)?$|"
                           r"who .{0,28}(?:tell me (?:more )?about|introduce) (?:him|your (?:owner|creator))$", text):
        return "aside:owner_intro", q
    if (maker and re.search(r"(?:是谁|是哪一?[个位]|是何人|[叫是]周恩泽|[叫是]小云雀|叫啥|叫什么|叫什么名字|叫谁|名字是?|姓名)(?:呢|吗|么|吧)?$|"
                            r"谁是你的?(?:开发者|作者|设计者|设计师)|^is (?:enze(?: zhou)?|skylark|he) your .+$|"
                            r"(?:你|惠)[, ]*(?:有没有|有|也有|还有|有自己的|还记得你的|记得你的)(?:主人|制作者)(?:吗|没|么)?$|^(?:主人|制作者|创造者)$|"
                            r"(?:谁是|谁才是|谁当).{0,8}(?:主人|制作者|创造者)|"
                            r"^(?:惠[, ]*)?(?:你|惠|站宠)(?:的|家)?(?:主人|制作者|创造者)(?:呢)?$|"
                            r"(?:who(?:'s| is)|what(?:'s| is) the name of) (?:your|megumi's) (?:owner|creator|master|maker|designer)$|"
                            r"^(?:what(?:'s| is) )?your (?:owner|creator|master)(?:'s name| called)?$", text)
            or re.search(r"(?:你|惠).{0,8}(?:被创造|被制作|被做出|谁的站宠)|(?:他|小云雀|周恩泽).{0,4}(?:是你什么人|是你的谁|做的你|做了你)|"
                         r"(?:你|惠)(?:就|也|到底|是不是|是|由){1,3}(?:你家?|你的)?(?:主人|他|小云雀|周恩泽)(?:亲自|自己)?(?:做|制作|创造|设计)(?:的|出来的)|"
                         r"(?:小云雀|周恩泽|他)和你(?:是|什么|有).{0,5}(?:关系|朋友)|do you (?:have|know) (?:an? |your )(?:owner|creator|master)|"
                         r"你和(?:他|小云雀|周恩泽).{0,4}关系|谁(?:把|给|让)?(?:你|惠)(?:做|制作|创造|设计|造|画)(?:出|了|出来)?的?$|"
                         r"谁(?:是|把|给|为)?(?:你|惠)?(?:做|制作|创造|设计|开发|造|画)(?:了|出|出来|的)?(?:你|惠|这个站宠)(?:的|呢|吗)?$|"
                         r"(?:你|惠|站宠).{0,5}谁(?:给|把你)?(?:做|设计|创造|制作|开发|造|画)(?:出|了|出来)?的?$|"
                         r"你们.{0,5}(?:怎么认识|怎么相识)|你俩.{0,5}(?:关系|怎么认识)|(?:你|惠).{0,6}(?:主人|制作者).{0,6}关系|"
                         r"(?:是|就是|是不是)(?:你|惠)(?:的|家)?(?:主人|制作者)(?:吗|么)?$|"
                         r"谁发明了?你|who (?:made|created|designed|built|drew|coded) (?:you|megumi|this mascot)(?: here)?$|"
                         r"who owns you|who do you (?:belong to|work for)|who is (?:the person )?behind you", text)):
        return "aside:relationship", q
    if re.search(r"(?:讲|听|说|聊|知道|了解).{0,8}(?:他|主人|小云雀|周恩泽|站主).{0,5}(?:故事|小事|趣事|一件事|一件事儿)|"
                 r"讲件跟他有关的事|(?:story|something interesting|something fun|a fun fact) about (?:him|enze|your (?:owner|creator))", text):
        return "aside:owner_story", q
    if re.fullmatch(r"(?:请|可以|你能|给我|能不能|那|想|再|多|详细)*(?:介绍|了解|讲|说|聊)(?:一下|下|聊|讲|说)?(?:他|作者|站主|周恩泽|小云雀)(?:的)?"
                    r"(?:个人资料|个人信息|个人背景|背景|详情|资料|情况|这个人)(?:吗|吧|呢)?|"
                    r"(?:回到|回到刚才的)(?:你的?)?(?:主人|制作者|小云雀|周恩泽)(?:那个|的)?话题(?:吧)?", text):
        return "aside:owner_intro", q
    if (maker and re.search(r"(?:介绍|说说|讲讲|聊聊|了解|认识|资料|详情|详细|信息|做什么的|干啥的|做啥的|什么人)|"
                            r"about your |introduce your |what does your .{0,12} do$", text)
            and not re.search(r"项目|工作|作品|经历|简历|学习|爱好|游戏|音乐|动画|网站|推荐|喜欢|学校|专业|联系|"
                              r"(?:projects?|studies|music|games?|anime|hobbies|contact|site|résumé)", text)
            or re.fullmatch(r"(?:请|那|再|多|给我|我想|能不能|可不可以|可以|我第一次来[, ]*想)*(?:讲讲|介绍一下|介绍|了解一下|了解|多了解|说说|聊聊)"
                            r"(?:你的|这个网站的)?(?:他|站主|作者|小云雀|周恩泽)(?:的?(?:详细资料|情况|信息|详情|资料|背景)|吧|吧好不好|吗)?|"
                            r"(?:关于)?(?:周恩泽|小云雀|主人|站主)你.{0,6}(?:记得|知道|了解).{0,4}|"
                            r"关于(?:他|站主|小云雀|周恩泽|主人)你(?:能|可以)告诉我什么|你知道(?:他|主人|站主|小云雀|周恩泽)多少事|"
                            r"你还知道他什么|他(?:是|现在是)(?:做什么的|干啥的|干什么的)|tell me more about (?:him|enze)|"
                            r"how well do you know (?:him|enze)|what can you tell me about (?:him|enze)", text)):
        return "aside:owner_intro", q
    if last in THREADS["maker"][0] and re.fullmatch(
            r"(?:那|然后|再|多)?(?:他呢|还有|还有什么|讲讲他|说?详细一?点|具体一?点|说一个|继续|讲下去|说说|说个细节|展开说说|"
            r"举个例子|展开讲讲|为什么|然后|再来一个)(?:呢|吗|吧)?|(?:tell me more|what else|more|another detail|go on|how so|why)", text):
        more = {"relationship": "aside:owner_intro", "owner_intro": "aside:owner_story",
                "owner_story": "aside:owner_voice", "owner_voice": "aside:opinion_more",
                "owner_art": "fact:drawing", "owner_fond": "aside:owner_voice", "site_credit": "why"}
        return more.get(last, "aside:opinion"), q
    if last == "owner_story" and re.search(r"最早那版|first site", text):
        return "fact:first_site", q
    if about and re.search(r"(?:他|小云雀|站主|周恩泽).{0,5}(?:怎么联系|联系上)|联系(?:到|上)?(?:他|小云雀|站主|周恩泽)|网上.{0,6}找到(?:他|小云雀|周恩泽)|reach (?:him|enze)\b", q):
        return "contact", q
    if about and re.search(r"^(?:那|所以)?(?:他|小云雀|周恩泽|站主|作者)(?:本人|的)?(?:叫(?:什么|啥)(?:名字)?|名字|姓名|真名)(?:呢|是啥|是什么)?[?.。! ]*$|"
                           r"what(?:'s| is) (?:his|enze's) (?:real )?name", q):
        return "bio", q
    if maker and re.search(r"做过什么|做了什么|有哪些作品|有什么项目|what (?:has|did) your .{0,10} (?:build|make)", text) and not re.search(r"游戏|音频|项目.{0,6}细节", text):
        return "work", q
    return "", q


def switch_speaker(q, state):
    """A short 'and you?' changes who is speaking, not the subject under discussion."""
    previous = state.get("aside", "")
    topic = state["topic"].split(".")[0]
    if re.fullmatch(r"(?:那|换成)?(?:他|小云雀|站主|作者)(?:自己|本人)?呢|(?:what |how )?about (?:him|enze)|and (?:him|enze)", q):
        return {"wish": "goal", "voice_tone": "goal", "my_game": "games", "my_anime": "anime",
                "romcom": "anime", "rewind": "anime", "patient": "anime",
                "blue": "aside:coverchoice", "keep_blue": "aside:coverchoice", "blue_win": "aside:coverchoice",
                "repeat_mood": "aside:his_mood", "habit": "favorites",
                "mood": "aside:his_mood", "mood_playing": "aside:his_mood", "fault": "aside:his_fault",
                "dislike": "aside:his_dislike",
                "my_art": "fact:illustration", "my_name": "aside:his_name", "attitude": "aside:opinion",
                "taste": "favorites", "common": "goal", "opinion": "aside:own_words"}.get(
                    previous, "listen:his" if state.get("track") else "aside:rank" if state.get("last") == "reason" else "bio")
    if re.fullmatch(r"(?:那|换成|换作|如果是|要是|要是换成)?(?:你|惠)(?:自己|本人)?呢|(?:what |how )?about (?:you|megumi)|and you", q):
        if previous in {"two_keys", "replay", "retake", "save_key"}:
            return "aside:my_key"
        if previous in {"coffee", "drink"}:
            return "aside:snack"
        if previous in {"good_news", "shared_joy", "celebrate", "setback", "tired", "company_quiet"}:
            return "aside:" + mood(state)
        if previous == "his_mood":
            return "aside:" + mood(state)
        if previous in ("his_fault", "his_dislike"):
            return "aside:" + previous.removeprefix("his_")
        if state.get("track"):
            return "listen:mine"
        if previous in ("opinion", "opinion_reason", "opinion_words", "opinion_more", "impression"):
            return "aside:attitude"
        if previous == "his_name":
            return "aside:my_name"
        if previous in ("games_chat", "anime_chat", "music_chat"):
            return {"games_chat": "aside:my_game", "anime_chat": "aside:my_anime", "music_chat": "aside:taste"}[previous]
        if state.get("detail") == "illustration":
            return "aside:my_art"
        if previous == "rank" or state.get("last") == "compare":
            return "favorite" if len(state["choices"]) == 2 else "signature"
        if state.get("last") == "recommend" and len(state["interests"]) == 1:
            topic = state["interests"][0]
        return {"goal": "aside:wish", "games": "aside:my_game", "anime": "aside:my_anime",
                "music": "listen:mine", "sound": "listen:mine", "bio": "hui", "workbench": "aside:my_art",
                "favorites": "aside:taste"}.get(topic, "aside:taste")
    return ""


def mood(state):
    return "mood_playing" if state.get("player", "")[:1].isupper() else "mood"


# A short acknowledgement shouldn't turn "and him?" into a new biography.
BACKCHANNELS = {"ack", "laugh", "sorry"}
LISTENING = {"vent", "tired", "listening", "unseen", "upset", "self_blame", "mutter", "no_advice", "stuck",
             "alone", "argument", "hurt", "admit", "talk_it_out", "company_quiet", "setback", "tomorrow", "rain_here"}
NO_PROMPTS = {"space"} | {name for name, line in ASIDES.items() if not line.prompts}
PERSONAL = {"opinion", "opinion_reason", "opinion_words", "opinion_more", "impression"}
OUTRO = {"dislike", "keep_outro", "skip", "skip_again", "finish", "deal", "deal_recall"}

# Keep just the last resumable beat when the visitor follows a site link.
# Each summary is deliberately true even if a model chose different wording.
THREADS = {
    "maker": ({"relationship", "owner_intro", "owner_story", "owner_voice", "owner_design", "owner_art", "owner_fond", "owner_name", "owner_offline", "owner_care", "owner_sources", "site_credit", "own_vote"},
              ("在聊小云雀。他是我的主人，也是做出我的那个人。", "We were talking about Enze Zhou, my owner and creator.")),
    "keys": ({"two_keys", "replay", "replay_why", "retake", "save_key", "my_key", "honest", "second_compliment"},
             ("我借你两颗键，重过一秒，或者重说一句。", "Two buttons. Relive a second or take back one sentence.")),
    "dream": ({"dream", "trade"}, ("刚才咱们在猜，封面上的我要是开口会说什么。", "We were imagining what the other me on the cover would say.")),
    "tempo": ({"chat", "fast", "slow"}, ("聊我适合唱快歌还是慢歌呢。", "We were guessing if I’d sing something fast or slow.")),
    "autumn": ({"autumn", "leaf"}, ("说到秋天，我还在挑踩起来最响的那片落叶呢。", "Autumn. I’m still looking for the crunchiest leaf.")),
    "hair": ({"blue", "blue_reason", "keep_blue", "blue_win", "blue_rebuttal", "coverchoice", "my_color", "fav_color", "other_color", "got_it"},
             ("聊我头发里那撮蓝呢。先说好，我还想留着它。", "My blue streak. I’m still voting to keep it.")),
    "style": ({"earring", "mismatch", "pair"}, ("聊我的耳夹呢。成双的好买，凑两只不一样的才好玩。", "My clip-ons. Finding two that don’t match is the fun part.")),
    "voice": ({"wish", "voice_tone"}, ("说到我想要个一听就能认出来的声音。", "I was wishing for a voice you’d recognize right away.")),
    "anime": ({"my_anime", "anime_chat", "romcom", "rewind", "patient"}, ("聊恋爱喜剧呢。我比主角还着急那种。", "Rom-coms. I’m always less patient than the leads.")),
    "pets": ({"pets", "dogs", "cats_too", "cat_correction"}, ("说到猫猫狗狗了。", "Cats and dogs, remember?")),
    "story": ({"story", "pose", "talk"}, ("我在跟你讲封面上那个我。", "I was telling you about the other me on the sleeve.")),
    "daydream": ({"daydream", "daydream_why"}, ("你给我出了道假设题，我在想能听到什么声音。", "You gave me a what-if. I was imagining what I might hear.")),
    "ears": ({"earcups", "hearing"}, ("聊我这副耳机呢。", "We were talking about my headphones.")),
    "tiny": ({"habit", "taste", "tiny_why"}, ("聊我听歌老爱倒回去找的那些小动静。", "Those little sounds I keep rewinding songs for.")),
    "name": ({"nick_origin", "his_name", "nickname"}, ("说到我为什么叫他小云雀。", "We were talking about Enze’s nickname.")),
    "owner": (PERSONAL | {"tinker"}, ("你问我怎么看小云雀来着。", "We were talking about my impression of Enze.")),
    "outro": (OUTRO, ("咱俩聊到一首歌的最后两秒了。", "We were on the last two seconds of a song.")),
    "shop": ({"escape", "shop", "shop_together", "sold"}, ("聊到我想去唱片店，把自己的封面往前挪。", "I was plotting to sneak my sleeve to the front of a record shop.")),
    "pick": ({"stay", "me", "disc"}, ("我在跟那张黑胶比谁更抢眼。", "I was competing with the record for your attention.")),
}
THREAD_BY_BEAT = {beat: group for group, (beats, _) in THREADS.items() for beat in beats}

# A repeated question gets a second angle, not another copy of the same reply.
SECOND_TAKE = {
    "opinion": "opinion_more", "mood": "repeat_mood", "attitude": "habit", "taste": "my_anime",
    "relationship": "owner_name", "owner_intro": "owner_story", "owner_sources": "own_words",
    "habit": "tiny_why", "story": "escape", "offday": "quiet_side", "earring": "pair",
    "romcom": "anime_chat", "my_anime": "romcom", "blue": "blue_reason", "my_color": "blue_reason",
    "stay": "chat", "dislike": "habit", "escape": "shop",
    "lost": "missed_again", "unknown_me": "missed_again", "two_keys": "chat",
    "company_quiet": "pause", "listening": "ack", "dream": "trade", "my_key": "honest", "autumn": "leaf",
}


def social_boundary(q, state):
    """A request for space has priority over an incidental mention of music."""
    last = state.get("aside")
    if re.fullmatch(r"(?:(?:好[的吧]?|算了|嗯|那|行|我们|咱们|先|就|今天)[, ]*)*(?:聊到这[儿里]?|到这[儿里]?|说到这[儿里]?|这样吧|不聊了|不说了)[吧了]*|"
                    r"(?:let.s |we can )?(?:leave it (?:here|there)|call it a day|that.s (?:enough|it) for today)", q):
        return "enough"
    if re.search(r"自言自语|自己(?:跟|和)自己说话|(?:talk|talking) to myself|think out loud", q):
        return "mutter"
    if re.search(r"(?:别|不要|不用|停止|不想)(?:再|先|跟我|和我|多|继续){0,2}(?:说话|聊天|出声|理我|打扰我|吵我|回[我复])|"
                 r"(?:安静|静静|一个人)(?:地|的)?(?:待|坐|呆)|(?:想|让[我咱]|可以|咱俩).{0,3}(?:静一静|静静|安静一会)|"
                 r"\b(?:please be quiet|no talking|(?:don.t|didn.t) (?:talk|reply)|stop talking|sit (?:in silence|quietly)|have some quiet)\b", q):
        if re.search(r"(?:音乐|歌|曲子).{0,8}(?:留着|放着|别停|不用停|继续)|(?:keep|leave|left).{0,12}(?:music|song)", q):
            return "quiet_music"
        return "rest" if last in ("tired", "one_ear") else "pause"
    if re.search(r"(?:别|不要|不用|不必|不想|不太想)(?:再|给我|听|你|跟我|一直|老是){0,4}(?:安慰|劝|哄|讲道理|出主意|给建议)|no advice|don.t try to cheer me up", q):
        return "no_advice"
    if re.search(r"(?:别|不用|不太想|不需要|不想|不要)(?:再|老|听|你|给我|总|一直|被){0,4}(?:推荐|安利|推销)|别.{0,4}导游|"
                 r"我不是来听推荐的|(?:no more|stop|don.t give me) (?:recommendations|suggestions|recommending things)", q):
        # “不要推荐游戏，我想看声音” changes the filter rather than ending suggestions.
        if not re.search(r"(?:但|而是|想看|想听|换成|改成|换个|只要|instead|but).{0,10}(?:音乐|声音|动漫|游戏|项目|作品|歌|音频|配乐|art|games?|audio)", q):
            return "no_pitch"
    return ""


def listen_to_visitor(q, last):
    """A personal aside is handled locally. No recording or inference about Enze."""
    if re.search(r"(?:能|想|可以|不如|就|请|愿意)?.{0,2}陪(?:陪)?我(?:一会儿?|一下|坐会儿?|待会儿?|呆会儿?|一阵子)|"
                 r"(?:stay|sit) (?:here )?with me(?: for a (?:bit|while))?", q) and not re.search(r"不用|不想|不必|别|don.t", q):
        return "company_quiet"
    if re.fullmatch(r"(?:我这[边里儿]?|我们这[边里儿]?|这[边里儿]|外[面头]|窗外|今天|现在|又|开始|还在|正在|突然|已经|, ?)*(?:下(?:起了?|着)?(?:[大点小]了?)?雨|下雨了)(?:了|呢|了呢|了吧)?|"
                    r"it.s raining(?: outside| here| again)?", q):
        return "rain_here"
    if re.search(r"(?:明天|以后|一切).{0,6}(?:会|能).{0,4}(?:好起来|变好|好点|好一点)|will (?:it|things|tomorrow) (?:be|get) better", q):
        return "tomorrow"
    # A reply to "what happened?" belongs to the visitor, even when it mentions school or work.
    event = r"(?:面试|考试|答辩|复试|申请|考核|笔试|比赛|offer|interview|exam|audition)"
    if last == "celebrate" or re.search(event, q):
        if re.search(r"没(?:能|有)?(?:过|通过|考上|拿到|成功)|挂了|落榜|被拒|失败了|没戏了|didn.t (?:pass|get)|failed|rejected", q):
            return "setback"
        if not re.search(r"不|还没|没有|能不能|[吗么]|要是|如果|would|could|didn.t|not\b", q):
            if re.search(event + r".{0,6}(?:过了|通过|考上|成功了|拿到了|赢了)|"
                         r"(?:通过了?|过了|拿到了?|考上了?|收到了?|赢了).{0,5}" + event +
                         r"|i (?:finally )?(?:passed|got the job|got in|made it)", q):
                return "good_news"
            if last == "celebrate" and re.fullmatch(r"(?:我|终于|总算|终于等到)*(?:过啦|过了|通过了|上岸了|考上了|拿到了|赢了|成功了)", q):
                return "good_news"
    if re.search(r"(?:谢谢|感谢).{0,5}(?:听我|愿意听|陪我)|thanks? (?:you )?for listening", q):
        return "heard"
    if re.search(r"(?:好受|舒服|好多|轻松)(?:多|些|一点)?了|i feel (?:much |a little )?better", q):
        return "relieved"
    if re.search(r"(?:我|感觉|真|好|太).{0,4}委屈|i feel hurt", q):
        return "upset"
    if re.search(r"(?:我|今天|有点|最近).{0,7}(?:孤独|寂寞|孤单)|i(?:.m| feel) (?:a bit )?lonely", q):
        return "alone"
    if re.search(r"(?:我|今天|朋友|同学).{0,12}(?:吵架|吵了|闹别扭)|i (?:had a fight|argued)", q):
        return "argument"
    if re.search(r"想.{0,4}(?:吐槽|抱怨|发牢骚)|让我.{0,3}(?:吐槽|抱怨)|can i (?:vent|rant)|just listen", q):
        return "vent"
    if last in LISTENING | {"heard", "relieved"}:
        if re.search(r"难听|伤人|伤到我|hurtful|hurt me", q):
            return "hurt"
        if re.search(r"我.{0,5}(?:有错|不对|没做好)|my fault|i was wrong", q):
            return "admit"
        if last in ("argument", "admit", "hurt") and re.search(r"怎么办|怎么说|怎么做|what should i", q):
            return "talk_it_out"
        if re.search(r"我.{0,6}(?:怎么办|该干嘛|怎么做|从何开始)|^怎么办|what should i do|where do i start", q):
            return "small_step"
        if re.search(r"你.{0,8}(?:经历过|有过|也会|有这样的经历)|have you (?:ever|been through)", q):
            return "no_experience"
        if re.search(r"(?:没人|没有人|都没|谁也没).{0,6}(?:看到|看见|注意|认可)|no one (?:saw|noticed)", q):
            return "unseen"
    return ""


# These pairs are spoken by Megumi. A short answer belongs to that question,
# even when the visitor has already been looking at a list of projects.
PAIR_ANSWERS = {
    "two_keys": ("replay", "retake"), "chat": ("fast", "slow"), "stay": ("disc", "me"),
    "story": ("pose", "talk"), "cat_home": ("cat_runs", "cat_ignores"),
    "bored": ("fire", "quiet"), "mistake": ("attitude", "vent"),
}


def answer_her(text, last):
    """Use the question she actually asked, never a raw transcript or a visitor profile."""
    if last in PAIR_ANSWERS:
        choice = re.fullmatch(
            r"(?:那|当然|肯定|我|就|选|要|是|挑|按|还是|觉得|应该|会){0,7}"
            r"(前者|后者|头一个|第?[一二12两][颗个种项句条]?|前面那个|后面那个)(?:好|吧|呢|了)?|"
            r"(?:i(?:.d|.ll)? (?:choose|pick|take|say|go with) )?(?:the )?(first|second|former|latter|1st|2nd)(?: one)?", text)
        if choice:
            answer = choice[1] or choice[2]
            return PAIR_ANSWERS[last][int(bool(re.search(r"后|二|两|2|second|latter", answer)))]
    if last in ("two_keys", "replay", "replay_why", "retake", "save_key", "my_key"):
        if last == "my_key" and re.fullmatch(r"(?:那|你|那你)?(?:想说什么|想说啥|然后呢|是什么|说吧|接着说|继续|为什么呢?|为啥|说来听听)|what.*|why|go on|tell me", text):
            return "honest"
        if last == "replay" and re.fullmatch(r"为啥呢?|为什么呢?|怎么说|why|how come", text):
            return "replay_why"
        if re.search(r"都不(?:想|按|选|要|用)|不按|留着|先存|neither|save (?:both|them)", text):
            return "save_key"
        if re.search(r"想重说|重说一|收回来|收回去|重新说|再说一遍|说错.{0,4}话|take (?:it|that) back|say it again|redo (?:the|a) sentence", text):
            return "retake"
        if re.search(r"再过|重过|再来一秒|重温|快乐的|开心的|喜欢的那|replay|relive", text):
            return "replay"
        if re.fullmatch(r"(?:那|要是|换成|如果)?你(?:自己|先|来|会|想|要|怎么|更|会怎么){0,4}(?:选|挑|按|说)(?:哪[个颗一]|哪一颗|哪一个|什么|吧|呢)?|"
                        r"(?:why|how come|you first|your turn|(?:which|what) would you (?:choose|pick|press))", text) or text in ("为什么", "为啥", "为什么呢"):
            return "my_key"
    if last in ("shy", "honest") and not re.search(r"不|没|not |don.t", text) and re.search(
            r"好看|漂亮|可爱|好美|(?:you.re|you are|look).{0,9}(?:pretty|cute|beautiful)", text):
        return "second_compliment"
    if last == "mistake":
        if re.fullmatch(r"问你|你自己|说你|关于你|about you", text):
            return "attitude"
        if re.fullmatch(r"说我自己|我自己|关于我|about me", text):
            return "vent"
    if last in ("missed_again", "lost") and re.fullmatch(r"(?:好|行|那)?[, ]*(?:你先|你来)(?:说|讲|聊|起个头)?吧?|都行|可以|sure,? you start|you first|yes", text):
        return "two_keys"
    if last == "dream" and re.search(r"她.{0,8}(?:说|讲|开口)|第一句|梦里|然后呢|^继续$|would she say|in your dream|what next", text):
        return "trade"
    if last == "autumn" and re.search(r"^为啥|^为什么|脆|落叶|叶子|踩|why|leaves|crunch", text):
        return "leaf"
    if last in ("cat_home", "cat_name"):
        if re.search(r"不(?:理|来|动|搭理)|懒得|装.{0,5}(?:听|没)|只动|耳朵|ignores?|ear|pretend", text):
            return "cat_ignores"
        if re.search(r"跑|过来|扑|冲|蹭|come|run|rush", text):
            return "cat_runs"
        if re.search(r"它叫|名字|名叫|named|name is", text):
            return "cat_name"
    if last in ("fast", "slow") and text in ("为什么", "为啥", "为什么呢", "why", "how come"):
        return "habit" if last == "fast" else "dislike"
    if last in ("lost", "missed_again", "unknown_me", "script") and re.search(r"没听懂|不懂|没明白|答非所问|不是这个意思|not what i meant|don.t understand", text):
        return "mistake"
    return ""


def about_me(text, last):
    """Small talk addressed to Megumi, not the visitor's or the author's biography."""
    if last == "story":
        if re.search(r"摆姿势|摆好|不动|封面|holding still|posing", text):
            return "pose"
        if re.search(r"说话|聊天|跟我聊|talking|chatting", text):
            return "talk"
    if last == "games_chat":
        if re.fullmatch(r"当然(?:会)?|会|会的|是的|我会|经常|yes|i do|always", text):
            return "volume_up"
        if re.fullmatch(r"不(?:太|会|会的|一定)?|从不|不会调|no|never|i don.t", text):
            return "volume_down"
    if re.search(r"你(?:自己)?的故事|聊聊你的生活|你自己的生活|你有自己的生活|讲.{0,5}你的事|your (?:own )?(?:story|life)", text):
        return "story"
    if re.search(r"你.{0,6}(?:喜欢|满意|爱).{0,5}(?:名字|叫惠)|do you like your name", text):
        return "name_like"
    if re.search(r"你.{0,8}(?:想|会|准备).{0,4}(?:去哪|去哪[里儿]|去什么地方)|where would you go", text):
        return "escape"
    if re.search(r"(?:你|惠).{0,12}(?:烦恼|孤独|寂寞|孤单|不开心的时候|不想说话的时候|每次都这么开心)|"
                 r"(?:you|megumi).{0,16}(?:ever feel lonely|ever lonely|always happy|ever worry)", text):
        return "offday"
    if re.search(r"给自己.{0,6}设定|你.{0,4}有什么秘密|your little secret", text):
        return "habit"
    if re.fullmatch(r"(?:那)?你(?:现在|自己)?(?:最)?想要什么(?:呢)?|what do you want most", text):
        return "wish"
    if re.search(r"(?:聊|说|提).{0,6}(?:唱片|黑胶|音乐|听歌).{0,5}(?:够了|烦了)|"
                 r"(?:一直|老是|总是).{0,6}(?:唱片|黑胶|音乐|听歌)|除了(?:唱片|音乐|听歌)之外呢?$", text):
        return "earring"
    if last in ("pets", "dogs", "cats_too"):
        if re.search(r"不喜欢猫|讨厌猫|dislike cats|don.t like cats", text) and re.search(r"你|\byou\b", text):
            return "cat_correction"
        if re.search(r"狗|dog", text):
            return "dogs"
        if re.search(r"也喜欢|我.{0,4}(?:爱|喜欢)猫|me too|i like cats", text):
            return "cats_too"
    if re.search(r"猫.{0,6}狗|狗.{0,6}猫|\bcats? or dogs?\b|\bdogs? or cats?\b", text):
        return "pets"
    if re.search(r"雨天.{0,8}晴|晴.{0,8}雨天|rain.{0,10}sun|sun.{0,10}rain", text):
        return "rain"
    if re.search(r"想认识.{0,3}你|想了解.{0,3}你|问你自己|问的是你|问你本人|get to know you", text):
        return "attitude"
    if re.search(r"^你(?:今天|最近)?过得(?:如何|好[么吗]|好吗|怎么样)|how.s your day|how was your day", text):
        return "mood"
    if re.search(r"你.{0,5}(?:做梦|梦见|梦到|做过什么梦)|do you (?:ever )?dream\b|what do you dream about", text):
        return "dream"
    if re.search(r"你.{0,9}(?:不好意思|害羞|脸红|出糗)|do you (?:ever )?(?:blush|get (?:shy|embarrassed))", text):
        return "shy"
    if re.search(r"你.{0,9}(?:最喜欢|喜欢|偏爱|最爱).{0,5}(?:季节|哪一季|哪个季)|your favou?rite season|what season do you like", text):
        return "autumn"
    if re.search(r"给你(?:起|取|想).{0,4}(?:外号|昵称|绰号)|(?:can|could) i give you a nickname", text):
        return "nickname_offer"
    if re.search(r"你.{0,12}(?:固定|预设|写好|提前写|设定好|重复).{0,6}(?:话|回答|台词|回复|内容)|are your (?:answers|lines|replies) (?:prewritten|scripted|fixed)", text):
        return "script"
    if re.search(r"(?:你|惠).{0,6}(?:穿什么|穿啥|穿搭|怎么穿|怎么打扮)|what do you (?:usually )?wear", text):
        return "style"
    if re.search(r"你.{0,6}(?:喜欢喝|爱喝|喝什么|喝啥)|what do you like to drink", text) or (
            last in ("snack", "coffee") and re.fullmatch(r"(?:那|还有)?(?:喝的|饮料|喝什么|想喝什么)呢?|what about drinks", text)):
        return "drink"
    if re.search(r"(?:我|我家).{0,8}(?:养|有).{0,5}猫|i (?:have|adopted|own) a (?:cat|kitten)", text) and not re.search(r"没|想|如果|假如|能|不|要是", text):
        return "cat_home"
    if re.search(r"我(?:也|更|比较|很|挺|就|倒是|平时){0,3}(?:喜欢|爱|常喝|喝)(?:喝|冰|热|黑|一杯)?咖啡|i (?:like|love|prefer) coffee", text):
        return "coffee"
    # Open-ended fictional scenarios, separate from biographical or visitor questions.
    # Specific questions about the record shop, her voice and her look take priority.
    if (len(text) <= 72 and not re.search(
            r"我|网站|网页|屏幕|值班|放假|封面|唱片|耳机|头发|游戏|声音|配音|开口|标签|关掉|项目|作品|现实中|"
            r"\b(?:my|me|us|we|site|cover|sleeve|screen|day off|record|headphones|hair|game|voice|speak|project|tab)\b", text)
            and re.search(r"(?:要是|如果|假如|假设).{0,5}你.{0,6}(?:能|可以|变成|成了|有了|得到|会飞)|"
                          r"\bif you (?:could|were|became|had|got)\b", text)):
        return "daydream"
    return ""


def conversation(q, state):
    """Resolve a reply to a conversational turn before site navigation or song search."""
    last = state.get("aside", "")
    text = re.sub(r"^(?:惠惠?|megumi)[, ]+", "", q).strip(" ~。!?.…")
    space = social_boundary(text, state)
    if space:
        return space
    owner = re.search(r"小云雀|站[主长]|周恩泽|作者|\benze\b", text)
    third_person = re.search(r"(?<!其)他(?!们)|\b(?:he|his|him)\b", text)
    if not owner and (not third_person or last in ("argument", "hurt", "admit")):
        feeling = listen_to_visitor(text, last)
        if feeling:
            return feeling
    if not owner and not third_person:
        reply = answer_her(text, last)
        if reply:
            return reply
        response = about_me(text, last)
        if response:
            return response
    if re.search(r"(?:小云雀|站主|他).{0,6}(?:称呼你|怎么叫你|叫你什么)|what does (?:he|enze) call you", text):
        return "his_call"
    if re.search(r"问你.{0,6}(?:不是|没问).{0,6}(?:他|站主|小云雀)|i meant you", text):
        return "attitude"
    why = re.fullmatch(r"(?:那|你|那你)?(?:为啥|为什么|怎么)(?:呢|这么想|这么觉得|这么说|这样说|这么在意|是这个细节)?|"
                       r"怎么说|哪里看出来的|why|how come|how so|why (?:is that|that detail|do you think so)", text)
    more = re.fullmatch(r"(?:那|再|你|那你)?(?:还有(?:什么)?(?:细节|例子|别的)?|比如|举个例子|(?:说|讲)一?个(?:例子|细节)?|"
                        r"展开说说|接着说|继续|然后呢)(?:呢|吗)?|another(?: detail| example)?|what else|anything else|tell me more", text)
    if last == "daydream" and (why or more):
        return "daydream_why"
    if re.fullmatch(r"(?:我|今天|我今天|我现在|现在|那你|你|请|我想)?(?:想静静|想安静一会儿?|想静一静|什么都不想听|啥都不想听|不想说话|安静点|"
                    r"不用说话|别说话|嘘+|不想聊了|让我静静|(?:让我)?自己待一?会儿?)(?:了|吧)?|i (?:want some quiet|need a moment|don.t want to talk)|just quiet|sh+h+", text):
        return "rest" if last in ("tired", "one_ear") else "pause"
    if re.fullmatch(r"(?:先|我)?(?:别|不用|别再|不要|不想|不需要)(?:再|给我|你|跟我|给我再){0,3}(?:推|介绍)(?:东西|作品|项目|了|任何东西|什么|歌|啦)*", text):
        return "no_pitch"
    if re.fullmatch(r"(?:嗯+|哦+|噢+|昂|好哦|行吧|了解了|知道啦|知道了|懂了|原来如此|这样啊|okay|m+h+m*|i see|got it)", text):
        return "ack"
    if re.fullmatch(r"(?:哈{2,}|嘿嘿+|哈哈哈+|笑死我?了?|有点好笑|绷不住了|笑死|hhh+|(?:ha){2,}|lmao)[~! ]*", text):
        return "laugh"
    if re.fullmatch(r"(?:对不起|抱歉|不好意思|sorry|my bad)(?:惠惠?|,? megumi)?", text):
        return "sorry"
    if (last in OUTRO or state.get("outro")) and re.search(
            r"反悔|(?:约定|说好的).{0,5}(?:作废|不算)|偏要切|还是要切|就切|非要切|skip(?:ping)? (?:it |the song )?anyway|take it back|deal.s off", text):
        return "skip_again"
    if re.search(r"(?:咱俩|咱们|我们|刚才|还记得).{0,9}(?:约定|说好|答应|约好)|what (?:was our deal|did we agree|did i promise)", text):
        return "deal_recall" if state.get("outro") == "deal" else "no_deal"
    if re.search(r"(?:刚才|刚刚|之前|刚|咱们|咱俩|我们).{0,6}(?:聊|说)(?:到哪|啥了|了什么|的什么)|"
                 r"^聊到哪|where were we|where did we leave off|what were we (?:talking|chatting) about", text):
        return "recap" if state.get("last_social") else "no_thread"
    if re.search(r"下次.{0,14}(?:介绍自己|介绍一遍|认识我|记得我|记住我)|(?:introduce myself again|remember me next time)", text):
        return "no_memory"
    if re.search(r"(?:叫|喊|称呼)你(?:小?惠惠?|megumi)|(?:can|could|may) i (?:just )?call you (?:megumi|惠)", text):
        return "first_name"
    if re.search(r"(?:外号|网名|小云雀|昵称).{0,12}你.{0,6}(?:起|取|想出|给他叫)|你.{0,10}(?:起|取).{0,8}(?:外号|昵称|网名)|"
                 r"did you (?:give|come up with|make up|pick).{0,18}(?:nickname|name)", text):
        return "nick_origin"
    if re.search(r"(?:小云雀|站主|作者|他).{0,12}(?:折腾|捣鼓|琢磨)|(?:he|enze) (?:like to )?tinker", text) and not re.search(r"网站|版本|几版|为什么|为啥|why", text):
        return "tinker"
    if re.search(r"(?:耳机|耳朵).{0,12}(?:夹|压|痛|疼|累|勒|舒服|闷|难受)|(?:夹|勒|压).{0,3}耳朵|headphones.{0,16}(?:hurt|tight|pinch|comfortable)", text):
        return "earcups"
    if re.search(r"听(?:得|不|没|有)?(?:到|见)我|听我说话|我说话.{0,6}听(?:见|到)|(?:can|did|could).{0,12}hear me", text):
        return "hearing"
    if last == "guess_song":
        if re.search(r"猜对|答对|猜中了|对了|got it|right guess|correct", text):
            return "lucky"
        if re.search(r"猜错|猜偏|错了|没猜|不对|wrong|missed", text):
            return "missed"
    if last in ("earring", "pair"):
        if re.search(r"不搭|难看|不配|配不上|不好看|不合适|clash|don.t match", text):
            return "mismatch"
        if re.search(r"今天戴|哪两|哪一?对|哪只|怎么配|啥样|which (?:two|pair|ones)|which.*today", text):
            return "pair"
    if last in ("habit", "taste") and (why or re.search(r"听不清|好听的|怎么听|有意思吗|what.s so (?:great|good)", text)):
        return "tiny_why"
    if not re.search(r"他|小云雀|站主|作者|\b(?:he|enze|his)\b", text):
        if re.search(r"耳夹|耳饰|饰品|耳环|发夹|配饰|(?:earrings?|clip-ons?|accessories|jewelry)\b", text):
            return "earring"
        if re.search(r"(?:除了|不算|别说).{0,6}(?:听歌|音乐|唱片|戴耳机).{0,16}(?:还|别的|其[他它]|爱好|干嘛)|"
                     r"你.{0,5}(?:闲下来|闲着|休息|有空).{0,10}(?:干[嘛啥]|做什么|做点啥|消遣)|"
                     r"(?:besides|apart from|other than) (?:listening to )?music|your spare time|you do for fun", text):
            return "earring" if last in ("my_anime", "romcom") else "my_anime"
    if last in PERSONAL:
        if re.search(r"(?:不|别|除了|撇开|跳过).{0,5}(?:项目|作品|毕设)|(?:besides|apart from|skip|no) (?:his |the )?(?:projects?|work)", text):
            return "opinion_words" if last != "opinion_words" else "opinion_more"
        if last == "opinion" and (why or re.search(r"这也叫|这也算|较真|较劲|为什么是这|为什么记得|让你这么|让你这样|怎么得出", text)):
            return "opinion_reason"
        if more or why:
            return {"opinion_more":"impression", "impression":"opinion_quiet"}.get(last, "opinion_more")
    if re.search(r"(?:别|不想|不要)(?:老|再)?(?:聊|讲|说|提)(?:他|小云雀|站主)(?:了|啦|$)|(?:聊聊|谈谈|讲讲|说说|聊点|想了解|聊的是)(?:你自己|你本人|你吧|惠自己)|"
                 r"那说说你|tell me about yourself|let.s talk about you|stop talking about (?:him|enze)", text):
        return "attitude" if last != "attitude" else "habit"
    if last in ("tired", "one_ear", "vent", "no_pitch", "pause", "rest"):
        if last == "tired" and (why or re.search(r"(?:摘|只|才|另).{0,4}一边|另一[只边]|why (?:just )?one|other ear", text)):
            return "one_ear"
        if re.fullmatch(r"(?:我想|想|就想|能让我|我能)?(?:吐槽|抱怨)(?:一下|几句|吗)?|(?:只|就)?想让你听我说|can i vent|just listen", text):
            return "vent"
    if not OWNER.search(text) and re.search(
            r"(?:你|惠).{0,9}(?:(?:跳过|切掉|略过).{0,5}(?:最后.{0,3}秒|结尾|片尾|尾奏)|(?:最后.{0,3}秒|尾奏).{0,6}(?:切歌|跳过|切掉))|"
            r"(?:do|would) you (?:ever )?skip (?:the )?(?:outro|ending|last (?:two|few) seconds)", text):
        return "keep_outro"
    if last in OUTRO:
        if re.search(r"(?:让|给|等|陪)你.{0,5}听完|(?:两秒|结尾|片尾).{0,4}(?:给你|归你)|你赢了|不切了|(?:deal|you win|let it play|you can finish it)\b", text):
            return "deal"
        if why:
            return "habit"
    if any(re.search(r"我.{0,8}(?:爱|喜欢|会|总是|习惯|经常|每次|都|提前).{0,12}(?:切歌|切掉|跳过(?:片尾|结尾|最后))|"
                     r"i (?:just |always |love to |like to |usually )?skip (?:the )?(?:ending|last|outro)", clause)
           and not re.search(r"不(?:会|喜欢|爱|想|太|切)|从不|没有", clause) for clause in re.split("[,。!]", text)):
        return "skip" if last != "skip" else "skip_again"
    if last in OUTRO and re.search(r"我(?:也|从来不|不).{0,9}(?:听完|切歌|回声)|我也是|me too|let it play out too|same here", text):
        return "finish"
    if last == "blue_win" and re.search(r"说说|反驳|听听|说来|听着|hear it|comeback", text):
        return "blue_rebuttal"
    if last == "keep_blue" and re.search(r"留着|留吧|别染|不染|keep (?:it|the blue)", text):
        return "blue_win"
    if re.search(r"金发|挑染|发色|造型|长相|发梢|头发|那撮蓝|一小撮蓝|hair|outfit|blue (?:streak|tips)", text) and re.search(
            r"给你设计|(?:自己|你|谁|小云雀).{0,6}(?:染|选|挑|定|设计)的|挑的|选的|谁画|谁设计|谁选|谁给|谁染|who (?:chose|picked|designed|dyed)|did you (?:dye|choose|pick)", text):
        return "coverchoice"
    if not re.search(r"他|站主|小云雀|作者|是谁|谁给|谁选|who |enze", text):
        if re.search(r"挑染|那.{0,2}蓝|蓝色|发色|头发|hair|blue streak", text):
            if re.search(r"没说不喜欢你|说的是发色|just (?:the|your) hair", text):
                return "got_it"
            if re.search(r"不.{0,3}喜欢|讨厌|难看|不好看|don.t like|dislike", text):
                return "my_color"
            if re.search(r"为什么.{0,5}蓝|喜欢蓝色|蓝.{0,5}重要|why blue|love blue", text) and "你" in text:
                return "blue_reason"
        if re.search(r"(?:染|换|要不|不如).{0,5}(?:全金|纯金|金色)|金色.{0,4}适合你|^(?:全金|纯金)(?:呢|怎么样)?$|去掉.{0,3}挑染|all blond[e]?", text):
            return "keep_blue"
        if re.search(r"(?:染|换|试试|改成).{0,3}(?:粉|紫|红|白|绿|黑|银|棕|橘|别的颜)色|try (?:pink|purple|red|another colou?r)", text):
            return "other_color"
        if last in ("attitude", "compliment") and (why or re.search(r"为啥.{0,5}哄|为什么.{0,5}哄", text)):
            return "noticed"
        if THREAD_BY_BEAT.get(last) == "hair" and (why or re.search(r"为什么.{0,4}蓝|蓝.{0,5}重要|why blue", text)):
            return "blue_reason"
        if re.search(r"(?:一|那|这|一小)撮蓝|蓝色那一?撮|蓝(?:色)?.{0,3}(?:挑染|发梢|发尾).{0,4}(?:好看|喜欢|可爱|漂亮)|"
                     r"(?:喜欢|爱|好看).{0,6}(?:挑染|那点蓝|蓝色发梢)|(?:bit of blue|blue streak|blue tips)", text):
            return "blue"
        if re.search(r"(?:like|love) your hair|你.{0,3}(?:发型|头发|挑染).{0,5}(?:好看|漂亮)", text):
            return "compliment"
    if last in ("wish", "voice_tone") and (why or re.search(r"(?:什么|怎样|哪种|什么样).{0,5}(?:声音|声线|嗓音)|kind of voice|sound like", text)):
        return "voice_tone"
    if last in ("romcom", "my_anime", "anime_chat"):
        if re.search(r"看口型|读唇|倒回|回放|read (?:their )?lips|rewind", text):
            return "rewind"
        if re.search(r"等下|等到下|耐心等|wait for", text):
            return "patient"
        if text in ("我也喜欢", "我也是", "我也爱", "你也喜欢", "me too", "same", "same here", "you too") or why:
            return "romcom"
    if re.search(r"我(?:也|最近在看|在追|最近喜欢).{0,6}(?:恋爱喜剧|恋爱番|恋爱动漫)|i (?:love|like) rom.?coms too", text):
        return "romcom"
    if re.search(r"你.{0,6}(?:小习惯|小癖好|小秘密|小怪癖|小爱好)|(?:little |odd )habits?", text) or (last in ("taste","attitude") and why):
        return "habit"
    if re.search(r"你.{0,6}别的爱好|你还喜欢什么$|any other hobbies", text):
        return "my_anime" if last != "my_anime" else "earring"
    if re.search(r"你.{0,6}自己的(?:想法|意见|主见)|你自己(?:会)?有(?:什么|啥)?想法|你.{0,5}有主见|own (?:ideas|opinions)", text):
        return "own_opinion"
    if re.search(r"(?:^|我.{0,8})(?:怎么叫你|怎么称呼你|叫你什么)|what (?:should|can) i call you", text):
        return "call_me"
    if last == "stay":
        if re.fullmatch(r"(?:(?:我|当然|是|先|看到|看见|注意到|最先|肯定|选|的|了|就|还|那个|小|一眼|第一眼|你旁边的|那张)){0,9}(?:唱片|黑胶|封面)|(?:the )?(?:record|vinyl|cover)(?: first)?", text):
            return "disc"
        if re.fullmatch(r"(?:我|当然|肯定|是|先|看到|看见|注意到|最先|的|了|就|还|选|第一眼){0,8}(?:你|惠)(?:啦|喽|呀|了)?|(?:you|megumi)(?:,? obviously| first)?", text):
            return "me"
    if last in ("escape", "shop", "shop_together"):
        if re.search(r"我陪你|我跟你|一起去|can i come|come with you", text):
            return "shop_together"
        if re.search(r"我买|买[一两二三]张|卖给我|i.ll buy|i.ll take it", text):
            return "sold"
        if why or re.search(r"没.{0,4}买|卖不|谁买|没人|nobody|no one buys", text):
            return "shop"
    if last == "chat" and re.fullmatch(r"(?:当然|肯定|我选|是|我觉得|唱)*[快慢]歌吧?|a (?:fast|slow) one", text):
        return "fast" if re.search(r"快|fast", text) else "slow"
    if re.search(r"(?:你|惠).{0,6}(?:最受不了|最不能忍|最无法忍受)|what can.t you stand", text):
        return "dislike"
    if re.search(r"(?:从|离开|跳出|走出|跑出|溜出).{0,6}(?:封面|封套|唱片|网页|屏幕).{0,6}(?:出来|下来|以后|想去|想干|会做)|"
                 r"(?:放假|不用值班|有一天假|下班).{0,12}你.{0,6}(?:想去|会去|去哪|想干)|(?:you had|on your) (?:a |the )?day off|"
                 r"if you could (?:leave|step out of|jump off) (?:the |your )?(?:cover|sleeve|screen)", text):
        return "escape"
    if re.search(r"(?:你|惠).{0,8}(?:臭美|爱美|自恋|夸自己|得意|这么拽)|^(?:有点|好|真|挺)臭美|a little vain|full of yourself", text):
        return "vain"
    if re.search(r"(?:^|[, ]|好吧)(?:我|我跟你|跟你)?开个?玩笑|逗你玩|逗你的|不逗你了|just kidding|teasing you", text):
        return "teased"
    if re.search(r"(?:你|惠).{0,6}(?:辣妹|jk\b|jk吗|jk风)|are you a gyaru", text):
        return "style"
    if re.search(r"你.{0,8}(?:怎么称呼他|叫他什么|怎么叫他)|what do you call (?:him|enze)", text):
        return "nickname"
    if re.fullmatch(r"(?:我|我又|我又回|我回|又回)来了|i.m back|back again", text):
        return "returning"
    if re.fullmatch(r"(?:你还|你会|你会不会|那你会)想我吗?|will you miss me", text):
        return "no_memory"
    if re.search(r"^(?:那|要不|不如|还是|我想|好吧|[, ])*(?:你|惠|来|换|找|聊|想|起|开).{0,5}(?:话题|起个头)(?:吧|呢|聊聊)?$|不知道.{0,4}(?:说|聊|讲)(?:点|些)?(?:什么|啥)|"
                 r"你想聊[些点]?(?:什么|啥)|你先[, ]*说什么都行|跟我说说话|"
                 r"you (?:start|pick a topic)|(?:start|pick) a (?:conversation|topic)|don.t know what to (?:say|talk about)", text) and not owner:
        return "two_keys" if last not in ("two_keys", "replay", "retake", "my_key", "honest", "save_key") else "chat"
    if re.search(r"(?:随意|随便).{0,3}(?:聊|扯)|聊点(?:随意|轻松|什么|啥)|聊个天|随便说点|just chat|small talk", text):
        return "chat"
    if re.fullmatch(r"(?:我|还是我|那我)(?:来|先)(?:说|讲|开始)吧?|i.ll (?:go|start)(?: first)?", text):
        return "vent"
    if not owner and not third_person and re.search(r"(?:我|有点|很|好|特别|挺|太)(?:紧张|担心|忐忑)|不知道我?能不能做好|i.m (?:so |a bit )?(?:nervous|worried)", text):
        return "nervous"
    if re.search(r"你(?:还)?想听什么[歌呢]?$|what would you like to hear", text):
        return "selfpick"
    if re.fullmatch(r"(?:你)?(?:怎么|为啥|为什么)(?:这么|那么)?安静|still there", text):
        return "here"
    # The visitor is talking about their day. Keep it local, even after opt-in.
    if not re.search(r"小云雀|站主|作者|他|项目|作品|(?:放|挑|来|推|听).{0,3}(?:歌|曲)|\b(?:he|enze|song|track)\b", text):
        if re.search(r"听我(?:说|讲|吐槽)|有点烦|今天.{0,6}(?:很糟|不太好|好烦)|不想听道理|can i vent|just listen", text):
            return "vent"
        if re.fullmatch(r"(?:我|嗯我)?(?:讲|说|吐槽)完了|i.m done talking", text):
            return "heard"
        if re.search(r"终于.{0,5}(?:写完|考完|搞定|做完|完成)|作业.{0,6}(?:写完|搞定)|i finally finished", text):
            return "done"
        if re.search(r"(?:作业|学习|上班|考试).{0,6}(?:不想|好烦|好难|累)|不想(?:写|做)作业|stuck on my homework", text):
            return "stuck"
        if re.search(r"(?:我|今天).{0,9}(?:好消息|好事|很开心|好开心|超开心|运气不错)|i.ve got good news", text):
            return "celebrate"
    return ""


def react(q, state):
    last = state.get("aside", "")
    # Keep the subject close to the feeling. “你觉得他…” asks about Enze.
    if re.search(r"(?:他|小云雀|站[主长]|作者).{0,5}(?:不开心|不高兴|心情不好|难过|很累|累了)", q):
        return "his_mood"
    if re.search(r"(?:你|惠).{0,4}(?:不开心|不高兴|心情不好|难过|很累|累了)|are you (?:unhappy|upset|sad)", q) and not re.search(r"我.{0,3}不开心", q):
        return mood(state)
    if re.search(r"(?:他|小云雀|站[主长]|作者)(?:今天|现在|最近|的|这会儿|还){0,3}(?:心情|开不开心|开心吗|高兴吗|过得怎么样|还好吗|累不累|(?:最近|今天)怎么样[?。! ]*$)|how(?: is|['’]s) (?:he|enze) (?:feeling|doing today)|(?:his|enze.s) mood", q):
        return "his_mood"
    if re.search(r"(?:你|惠)(?:今天|现在|最近|的|这会儿|还){0,3}(?:心情|开不开心|开心吗|高兴吗|过得怎么样|还好吗|累不累|怎么样[?。! ]*$)|how(?: are|['’]re) you (?:feeling|doing)|(?:how.s|what about) your (?:day|mood)|are you happy", q):
        return mood(state)
    if re.search(r"(?:他|小云雀|站[主长]|作者)(?:本人|的|会有|有|有什么|最大|什么|哪些){0,4}(?:毛病|缺点|弱点)|(?:his|enze.s) (?:biggest )?(?:weakness|flaw|fault)", q):
        return "his_fault"
    if re.search(r"(?:网页|页面|标签页|网站).{0,4}关[掉了闭]|关[掉闭了]?.{0,4}(?:网页|页面|标签页|网站)|close (?:the |this )?(?:tab|page|site|window)", q) and re.search(r"你|惠|\byou\b|megumi", q):
        return "goodbye"
    if re.search(r"(?:为什么|为啥|干嘛).{0,8}(?:做|设计|画|创造|加|放)(?:了|出|一个|了个|上|个){0,3}(?:你|惠|站宠)|why.{0,12}(?:make|create|draw|design|add) (?:you|megumi|a mascot)\b", q):
        return "purpose"
    if re.search(r"(?:他|小云雀|站[长主]|作者).{0,5}(?:最特别的地方|最让你印象深刻|印象最深|与众不同)|what (?:makes (?:him|enze) (?:special|different)|stands out about (?:him|enze))", q):
        return {"opinion": "opinion_more", "opinion_more": "impression"}.get(last, "opinion")
    if re.search(r"你是干什么的|你是做什么的|你有什么本领|你能干嘛", q):
        return "can"
    if re.search(r"(?:他|作者|站主|小云雀).{0,8}(?:最喜欢|最爱|最常看).{0,6}(?:角色|番|动漫|动画|游戏|漫画)(?!类型|题材|配乐)|(?:最近|现在).{0,5}追.{0,4}番|(?:his|enze.s) favou?rite (?:anime|manga|game|character)", q):
        return "unranked"
    if re.search(r"(?:你|惠)(?:自己|本人|最|更|会|比较|更想|最想){0,3}(?:喜欢|偏心|想留|在意|满意|爱|想选|选).{0,10}(?:细节|地方|设计|这站哪)|your favou?rite (?:detail|thing about the site|part of the site)", q):
        return "cover_detail"
    if re.search(r"(?:你|惠).{0,12}(?:偏心|喜欢|爱|想选|选).{0,6}(?:封面|封套|立绘|q版)|which (?:cover|portrait).{0,16}(?:prefer|like|pick)", q):
        return "my_art"
    if re.search(r"(?:有趣|有意思|好的|舒服的|喜欢的).{0,5}(?:对话|聊天)|(?:对话|聊天).{0,6}(?:有意思|有趣)|(?:good|interesting|fun) conversation", q):
        return "good_talk"
    if re.search(r"(?:你|惠).{0,6}(?:喜欢我|喜欢跟我聊|想和我做朋友)|我们.{0,5}(?:做|当|成为)朋友|do you like me|can we be friends", q):
        return "company"
    if re.search(r"(?:他|小云雀|站主|作者).{0,5}(?:讨厌|不喜欢|最烦|最怕)|what does (?:he|enze) (?:dislike|hate)", q):
        return "his_dislike"
    if re.search(r"(?:你|惠).{0,9}(?:偶像|星座|多大|几岁|生日|喜欢吃|爱吃什么|家乡|哪里人)|your (?:age|birthday|favou?rite food|star sign)|what do you like to eat", q):
        return "unknown_me"
    if re.search(r"(?:为什么|为啥|怎么会|怎么想到).{0,10}(?:叫|取名|取了|起名|用).{0,4}(?:小云雀|网名|znzskylark)|(?:网名|小云雀(?:ky)?|znzskylark).{0,6}(?:来历|来由|含义|意思|由来|怎么来的|怎么取的)|why.{0,20}(?:nickname|skylark)|origin of (?:his|the) name", q):
        return "his_name"
    if re.search(r"(?:为什么|为啥|怎么会).{0,8}(?:叫|取名).{0,4}(?:惠|megumi)|你的名字.{0,6}(?:来历|含义|怎么来的|由来)|why.{0,20}megumi|how did you get your name", q):
        return "my_name"
    if re.search(r"(?:你|惠)(?:有|的|自己|最|有什么|有没有|现在|想过|有什么样的){0,4}(?:愿望|梦想|目标|心愿|想做什么|想做的事)|what.{0,14}(?:your (?:dream|wish|goal)|do you (?:wish|dream|want to do))", q):
        return "wish"
    if re.search(r"(?:你|惠).{0,6}(?:能帮我(?:做|干|聊)?(?:什么|啥)|什么本事|哪些?本事|能聊(?:什么|哪些)|擅长什么|会做什么|会干嘛|有什么用|有哪些功能|能做些什么|能干什么|能干啥|(?:可以|能)做什么)|what can you (?:do|help)|how can you help", q):
        return "can"
    if re.search(r"不(?:太|怎么)?喜欢你|讨厌你|你.{0,3}(?:好烦|很烦|烦死|不可爱|不好看)|别烦我|leave me alone|i (?:dislike|hate|don.t like) you", q):
        return "space"
    if re.search(r"(?:你|惠).{0,8}(?:讨厌|不喜欢|烦|最怕)(?:的事|的东西|干嘛|什么|啥|哪件事|的是什么|哪个|哪种|别人.{0,5}切歌|切歌|听歌时)|what do you (?:hate|dislike)|your pet peeve", q):
        return "dislike"
    if re.search(r"(?:你|惠)(?:自己|本人|的|有|最大|什么|哪些|觉得自己){0,4}(?:毛病|缺点|弱点)|your (?:weakness|flaw|fault)", q):
        return "fault"
    if re.search(r"(?:你|惠)(?:最|平时|自己|更|比较|喜欢|喜欢看|爱看|爱玩|喜欢玩|最爱|常|爱){0,3}(?:什么|哪种|哪个|哪些|哪一?部|哪款|哪类|看什么|玩什么).{0,3}(?:动漫|动画|番|游戏)|(?:你|惠)(?:自己)?(?:最|平时|更)?(?:追什么番|玩什么|看什么番)|(?:what|which).{0,9}(?:games?|anime).{0,12}do you|your favou?rite (?:games?|anime)", q):
        return "my_game" if re.search(r"游戏|玩什么|games?", q) else "my_anime"
    if re.search(r"吉祥物|代言人|你是站主|你是站长|你在站里算|谁[在来]管.{0,4}网站|you.{0,14}(?:running|own|run) this (?:site|website)|site owner or", q):
        return "mascot"
    if re.search(r"你.{0,12}(?:无不无聊|无聊吗|很闷|会闷|待着|干嘛呢|平时干嘛|平时干什么|住在哪里|闷不闷|站在这|在哪[里儿]?)|不闷吗|do you (?:ever )?get bored|what do you do all day|where (?:do you live|are you)", q):
        return "sleevelife"
    if re.search(r"(?:你俩|你跟他|你们|你和).{0,16}(?:联机|一起玩|开黑|双排)|他.{0,4}(?:菜不菜|玩得好吗|打得好吗)|play together|do you play.{0,10}with him", q):
        return "teammate"
    if re.search(r"(?:你俩|你们|你和|你跟|他和你).{0,10}(?:相同|共同|一样|相似|像不像|很像|都喜欢)|(?:you two|you and (?:enze|him)).{0,12}(?:share|common|alike)", q):
        return "common"
    if re.search(r"(?:他|小云雀).{0,6}(?:想法|看法|意见).{0,8}(?:一样|相同|同意)|does (?:he|enze) agree", q):
        return "separate"
    if re.search(r"你对(?:他|小云雀|站主).{0,6}(?:不满|意见|想吐槽)", q):
        return "his_fault"
    if re.search(r"(?:他|小云雀|作者).{0,3}(?:最喜欢|最爱|最得意|最满意|最偏心).{0,7}(?:作品|项目|一个|这[个件]|哪[个件项])|(?:his|enze.?s) favou?rite project|his favou?rite too", q):
        return "rank"
    if re.search(r"主玩|哪(?:个|条)?(?:位置|路|英雄|区服)|打哪路|段位|本命英雄|战绩|胜率|[上中下]单吗|排位|(?:lane|champion|main|rank).{0,15}(?:league|lol|he plays?)|his (?:main|lane|rank)", q):
        return "game_limit"
    if re.search(r"(?:他|站主|作者|小云雀).{0,6}(?:自己|亲口|原话).{0,7}(?:说|原文|写的)|他.{0,6}原话|看原文|在哪.{0,5}原文|his (?:own )?words|in his own words", q):
        return "own_words"
    if re.search(r"有点累|好累|很累|太累|累死|心累|我累|疲惫|烦死|心情不好|难过|不太开心|不开心|想歇|想休息|压力.{0,3}大|i.m (?:so |a bit )?(?:tired|sad|exhausted|down|stressed)|rough day|long day", q):
        return "tired"
    if last in ("bored", "fire", "quiet", "options", "first_stop", "my_game") or state["topic"].startswith("storm"):
        choice = re.sub(r"^(?:那|要是|如果|换成|我会|我就|我选|选择|选|我|当然|就|还是){1,5}|^(?:and |what if i |what about |i would |i.d |i |if i |instead )+", "", q)
        choice = re.sub(r"(?:呢|吧|的话|会怎样|会怎么样|试试|instead)?[. ?!。]*$", "", choice).strip()
        if re.search(r"还有别的选项|其他选项|另外.{0,3}选项|other options", q):
            return "options"
        if re.fullmatch(r"回击|怼回去|反击|回嘴|怼他|顶回去|fire back|comeback", choice):
            return "fire"
        if re.fullmatch(r"沉默|不说话|不理他|保持沉默|一声不吭|什么也不说|silence|stay (?:quiet|silent)|say nothing", choice):
            return "quiet"
    if re.search(r"你.{0,8}(?:怎么[看评价]|觉得|怎么看待|眼[中里]的|印象|吐槽|喜欢).{0,5}(?:小云雀|站主|站长|周恩泽|作者|他(?:本人)?(?:是|怎|吗|呢|呀|[?。!]|$))|"
                 r"(?:小云雀|站长|站主|作者|周恩泽|他).{0,6}(?:在你眼里|给你的印象|是个?什么样的?人|是个怎样的?人)|对.{0,5}(?:小云雀|他|作者)的印象|评价一下(?:他|小云雀)|"
                 r"(?:you (?:think|make) of|your (?:take|impression|read) (?:of|on)|describe) (?:him|enze|the author)|what.s (?:he|enze) like", q):
        return "opinion"
    if re.search(r"你.{0,6}(?:关系|认识他|谁做的|和小云雀|和站主)|(?:你|惠).{0,10}(?:什么关系|谁画的|怎么来的|怎么做出来的|怎么诞生的|怎么画出来的)|谁.{0,6}(?:画的你|画了你|创造了你|做的你|设计的你|画的惠|创造了惠)|"
                 r"who (?:drew|designed|made|created) you|how did you come to be|how were you (?:made|created)|how do you know (?:enze|him)|your relationship", q):
        return "relationship"
    if re.search(r"(?:你|惠).{0,10}(?:真人|本人吗|是(?:个)?机器人|真的是人|是人吗|活的|在打字|是ai|人工智能|大模型|什么模型|聊天机器人)|是真人吗|are you (?:a |an )?(?:real|human|robot|person|ai|bot|enze)|who.s typing", q):
        return "real"
    if re.search(r"记得我|记住我|记忆吗|记得刚才|记得上次|下次还记|以前聊|之前聊|上次.{0,6}聊|保存.{0,4}对话|remember me|remember (?:this|our)|save our|have memory", q):
        return "memory"
    if re.search(r"客服|机器人一样|像说明书|像背书|背资料|背稿|念目录|像个?机器|太[僵生]硬|太官方|好官方|好机械|好像ai|robotic|customer service|sound like a bot|scripted", q):
        return "robot"
    if re.search(r"(?:你|惠).{0,6}(?:什么性格|的性格|性格|什么人设|人设|的设定|个性|脾气|(?:什么|怎)样的[人站女])|^有没有人设|your personality|what are you like", q):
        return "attitude"
    if re.search(r"(?:(?:你|惠).{0,7}|^)(?:好|真|很|太|蛮|挺|有点|超|这么|真是|实在是)?(?:可爱|好看|漂亮|美啊|萌|帅气|好美|好靓)|喜欢你|喜欢惠|夸夸你|you.{0,10}(?:cute|pretty|adorable|beautiful)|love your look", q):
        return "encore" if last == "compliment" else "compliment"
    if re.search(r"(?:你(?:自己|本人|平时)?|惠(?:自己)?)(?:呢[,，]?)?(?:最|比较|都|有啥|有什么|的)?(?:爱好|喜欢什么|喜欢干嘛|喜欢干什么|偏好|兴趣|爱干嘛)|what do you (?:like|love|enjoy)\b|your hobbies", q):
        return "taste"
    if re.search(r"陪我.{0,4}聊|(?:和你|跟你|随便|就想|只想|不想看作品就想)聊|聊会儿|聊聊天|交个朋友|想聊天|能聊天|可以聊天|聊点别的|keep me company|can we (?:talk|chat)|let.s (?:chat|talk)|be friends", q):
        return "stay"
    if re.search(r"给我加油|鼓励|打气|夸夸我|给我点动力|cheer me|encourage me", q):
        return "cheer"
    if re.search(r"好无聊|有点无聊|无聊了|^无聊[?。! ]*$|逗我|来点有[意趣]|有什么好玩|找点乐子|出道题|来道题|玩个游戏|来个小游戏|i.m bored|something fun|quiz me|play a game", q):
        return "bored"
    for name, pattern in (("wave", r"招手|挥.{0,2}手|打个?招呼|wave (?:at|to|for) me"),
                          ("hop", r"蹦|跳一下|跳一跳|bounce|\bjump\b"),
                          ("groove", r"跳个?舞|跳一支|踩.{0,2}拍|扭一扭|dance"),
                          ("nap", r"打.{0,2}[盹瞌]|睡一会|take a nap"),
                          ("peek", r"小惊喜|吓我一跳|给我个惊喜|peekaboo")):
        if re.search(pattern, q):
            return name
    return ""
