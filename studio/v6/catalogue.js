// The language is set before this script runs. Images and event values are shared.
(() => {
  'use strict';
  const english = document.documentElement.lang === 'en';
  const t = (zh,en) => english ? en : zh;
  const partLabels = t(['作品缘起','制作过程','回看与取舍'], ['Idea','Process','Reflection']);
  const projects = [
    {
      slug: 'character',
      title: t("语音驱动 3D 虚拟人", "Voice-Driven 3D Avatar"),
      type: t("毕业设计", "Senior thesis"),
      time: "2025.09 — 2026.05",
      role: t("虚拟人语音交互、表情控制与口型同步", "Interaction, facial animation and lip sync"),
      tools: "Unity · C# · OVRLipSync · TTS",
      image: "../v3/assets/voice.webp",
      caption: t("动漫方向概念插画 · 非模型实拍", "Anime concept art for the avatar"),
      line: t("在她开口之前，先让表情有回应。", "Could she smile before she speaks?"),
      parts: t([
        ["等她开口的几秒钟","对着虚拟人说完一句话，最漫长的是接下来那几秒。回答还在合成，屏幕里的她也一直没有表情。能不能让她先笑一下，再说话？","我在 Unity 里做了 MyTalkingAvatar，把语音识别、模型回答、语音合成和面部动画串起来，试着把等待的时间留给表演。"],
        ["让表情先到，口型再跟上","模型返回回答和情绪后，调度脚本立刻把情绪交给面部控制器。语音在另一边继续合成，等声音出来，OVRLipSync 再根据音频驱动口型。","我用愉悦度、唤醒度和支配感三个数值控制表情的变化。这样，即使都是高兴，轻轻一笑和兴奋地回应也能有所区别。"],
        ["设置表情平均早了 2.35 秒","毕设的 167 条常规异步日志从文本进入主流程开始计时，不计入前面的语音识别。程序平均在 2.09 秒时设置表情，在 4.44 秒时发出语音播放指令。","两次调用平均相隔 2.35 秒。日志没有测到屏幕上第一帧表情和扬声器实际出声的时刻。至于这段停顿看起来是否自然，还得请更多人试试。"]
      ], [
        ["The pause after a question","When I finished speaking, my avatar went still while the speech engine prepared her reply. I wondered how it would feel if she smiled during that pause.","I built MyTalkingAvatar, a Unity prototype that takes speech or text, generates a reply and animates a character as she answers."],
        ["Expression first, lip sync next","As soon as the model returns the response and its emotional cues, a script sets the expression. Speech synthesis continues in parallel. Once the audio is ready, OVRLipSync takes over the mouth movements.","I mapped three values to the face — valence, arousal and dominance. Even a single emotion like joy can look like a quiet smile or an excited grin."],
        ["A 2.35-second head start","Across 167 standard asynchronous log entries, the program set the expression at 2.09 seconds on average and requested playback at 4.44 seconds. Timing began when the text reached the main pipeline, after speech recognition.","The 2.35-second gap measures calls in the code. To learn how that pause feels, I’d still need to measure when the face first moves and the voice becomes audible, then ask people to try it."]
      ])
    },
    {
      slug: 'storm',
      title: "Persona Storm",
      type: "Game Jam",
      time: "2024.09",
      role: t("事件逻辑与界面", "Event logic and UI"),
      tools: "Unity · C# · UI · Audio",
      image: "../v2/posters/storm.svg",
      caption: t("双面具概念海报 · 非游戏截图", "Two masks from the concept poster"),
      line: t("今天的决定，明天换一个人格来承担。", "One persona makes a choice. Another wakes up with it."),
      parts: t([
        ["谁来过明天？","五种人格共用一个人的生活，每天轮换一次主导权。面试、安排下午和晚上的待办、深夜购物，一次次选择会改写余额和人格数值。","我们四个人一起参加了这场 Game Jam。我负责事件逻辑和界面，每次切换剧情时，都会先清掉按钮上一轮的点击监听。"],
        ["如果主持人拿你开玩笑","在脱口秀事件里，可以用冷幽默回击，也可以低头沉默。前者让 Barbara 增加 8 点，后者让 Cathy 增加 8 点，还会让 Dorothy 减少 4 点。","同一段对话，四个分支。图里每一行都是事件文件中一组真实的数值变化，点开可以对照。"],
        ["为什么不能只照顾一个人格？","开局时，每个人格都是 50 点。一天结束，接班的主人格如果低于 10 或高于 90，就会触发坏结局。","假如 Barbara 已经有 84 点，回击会把她推到 92。这一次，她的数值涨得最多。可如果明天由她主导，风暴就到了。"]
      ], [
        ["Who gets tomorrow?","Five personas share one life and take turns running it. A job interview, an afternoon errand or a late-night purchase can change their scores and the money they share.","I handled event logic and UI on a four-person game jam team. Before reusing a choice button, I cleared its previous click listener."],
        ["The host cracks a joke at your expense","On the talk show, a dry comeback gives Barbara eight points. Staying quiet gives Cathy eight and costs Dorothy four.","The scene has four branches. Each row in the chart uses the exact score changes from the game’s event file."],
        ["How a good comeback can cost you","Everyone starts at 50. At the end of the day, the game checks tomorrow’s lead persona. A score below 10 or above 90 triggers a bad ending.","If Barbara already has 84 points, that comeback takes her to 92. She gains the most from the joke. If she takes over tomorrow, you lose."]
      ])
    },
    {
      slug: 'workbench',
      title: "CelFrame",
      type: t("创作工具", "Creative tools"),
      time: "2026.10 — 2026.12",
      role: t("试稿需求与参数对照设计 · AI 开发", "Comparison design and review · AI-built tool"),
      tools: "Python · FastAPI · ComfyUI",
      image: "assets/workbench.webp",
      caption: t("Comfy Workbench 旧版工作流示意", "Early workflow · Comfy Workbench"),
      line: t("同一个角色，哪一处改动让她更像自己？", "Which change makes a character feel more like herself?"),
      repo: "comfy-workbench",
      tabs: t(["角色试稿","参数对照","版本记录"], ["Studies","Settings","Checks"]),
      parts: t([
        ["把改过的地方留下来","画同一个角色时，我常常喜欢上一张的发色，又舍不得这一张的光线。等到想回头看看改了什么，手边只剩一堆图片。","我提出了四张图的对照方案，AI 开发的 CelFrame 把试稿和生成参数放在一起。点开「追踪样图参数」，可以顺着旧版工作流，看看提示词、画幅和种子分别用在了哪里。"],
        ["四张图，一次只看一个变化","固定底模、尺寸、采样设置和种子。先打开 LoRA，用基础提示词画 A，加上细节画 B。再关闭 LoRA，用同样两组提示词画 C 和 D。","横着看提示词的差别，纵着看 LoRA 的影响。挑图时，我会先看发型和服装有没有变，再看光线和材质。"],
        ["试稿和测试分开记","2.0 版留下了三位原创角色的 21 张本机试稿。2.1 RC1 复核了这些图和任务记录，没有重新出图。","2026 年 12 月 20 日，Windows 本机测试 367 项通过、1 项跳过，浏览器检查 6/6。在线预览使用模拟响应，自选 LoRA 组合尚未实机出图。"]
      ], [
        ["Keeping track of each sketch","I like the hair color in one picture and the light in the next. When I want to see what changed, I often have only a folder of pictures left.","I proposed a four-way comparison. The AI-built CelFrame tool keeps each study with its settings. Open “Trace the image” to follow the prompt, canvas size and seed through the earlier workflow."],
        ["Four images, one change at a time","Keep the base model, dimensions, sampler settings and seed fixed. With the LoRA on, try a basic prompt for A and add details for B. Turn it off and repeat the two prompts for C and D.","Compare prompts across a row and the effect of the LoRA down a column. I look at hair and clothing first, then light and materials."],
        ["Studies and checks","Version 2.0 produced 21 local studies of three original characters. Version 2.1 RC1 checked those images against their job records without generating new ones.","On Dec 20, 2026, local Windows tests recorded 367 passes and 1 skip. Browser checks passed 6/6. Online previews used mock responses. Custom LoRA combinations still need a generation test."]
      ])
    },
    {
      slug: 'dialogue',
      title: t("论文变成一场对谈", "Papers in Two Voices"),
      type: t("SURF 2025 · 听力材料", "SURF 2025 · Listening exercises"),
      time: "2025.06 — 2025.11",
      role: t("参与工具迭代与云端环境配置", "App development and server setup with the team"),
      tools: t("Python · Streamlit · ElevenLabs", "Python · Streamlit · ElevenLabs"),
      image: "assets/voices.webp",
      caption: t("论文、双人台本与两条声轨", "A paper, a script and two voice tracks"),
      line: t("把一段难读的结论拆成提问和回答。", "A second voice asks the question a reader might have."),
      parts: t([
        ["读论文时，谁来追问？","一段文字读到一半，听众可能已经有了疑问。做这项暑期研究时，我想把这些问题写进台本，让另一个说话人接着问。","我参与了团队听力工具的迭代和云服务器、数据库配置。教师能在 Streamlit 里逐句修改台本，再用 ElevenLabs 分角色生成语音。"],
        ["从段落到两个声部","先切分文章并提取关键内容，再把观点分给不同的说话人。生成台本后，每句都要有明确的说话人，才能交给对应的声音去合成。","这里借用我的虚拟人毕业论文做个示范。把设置表情和发出播放指令的两个时间点拆开，先问「从哪一刻开始计时」，再追问「这时就会发出播放指令吗」。"],
        ["一句接得上，整篇才听得下去","在较长的对话里，需要检查角色有没有突然改变立场、摘要有没有漏掉原文的限定条件，以及切分处有没有生硬停顿。","工具能保存多个版本的台本，方便反复修改。公式、图表一类高度依赖版面的内容，仍需要先做额外处理。"]
      ], [
        ["Who asks the next question?","Halfway through a dense paragraph, a listener may already have a question. In this summer research project I tried giving that question to a second speaker.","I helped develop our team’s listening tool and configure its server and database. Teachers can edit a script line by line in Streamlit before generating speech with ElevenLabs."],
        ["From paragraphs to parts","I split the article into sections and pulled out the key points. Each line of the new script needed a speaker label so the audio pipeline could choose the right voice.","The example here uses my avatar thesis. One speaker asks when the timer starts. The other explains when the expression changes, prompting a follow-up about the audio."],
        ["Listening for the missing detail","In longer scripts I checked for shifts in a speaker’s position, missing qualifications and awkward pauses where two segments met.","The tool saves multiple versions of a script for revision. Equations and figures still need extra work because so much of their meaning comes from the layout."]
      ])
    },
    {
      slug: 'surf',
      title: t("SURF 2024 音频源分离", "SURF · Source Separation"),
      type: t("暑期研究", "Summer research"),
      time: "2024.06 — 2024.08",
      role: t("训练数据生成与音频实验", "Training data generation and audio experiments"),
      tools: "Python · PyTorch · Asteroid",
      image: "assets/surf.svg",
      caption: t("声源分离 · 概念封面", "Source separation · Concept cover"),
      line: t("两个人同时开口，能把声音分开吗？", "Can you hear one speaker when two talk at once?"),
      parts: t([
        ["一支麦克风，两个人","录一段对话，最麻烦的地方往往是两个人抢着说话的那几秒。调低音量，两个人的声音会一起变小。要单独听清其中一位，就需要把声源分开。","2024 年夏天，我在 SURF 项目中参与音频源分离实验。我的工作从准备训练数据开始。"],
        ["先把声音混在一起","假设手里有两条单独录好的声轨。把它们按时间对齐、相加，就得到了一条混合录音。保留原来的两条声轨，训练时便有了可以对照的答案。","团队使用 PyTorch 和 Asteroid 比较了不同的数据配置。点开波形图，可以看看两条声轨在同一时刻怎样叠加。"],
        ["一张海报怎么讲清楚声音？","团队把这项研究整理成了海报。这里用一组示意波形，把两条原声和混合声放在同一条时间轴上。","点开波形图，看看中间那条竖线。在这个例子里，一条声轨的波峰正好撞上另一条的波谷。混合声的采样值变成了零，两条原声各自的采样值却都不为零。"]
      ], [
        ["Two speakers, one microphone","When people talk over each other, turning down the recording makes both voices quieter. To listen to just one person, we need a way to separate them.","In the summer of 2024 I joined a project on audio source separation. My work started with preparing the training data."],
        ["First, mix the tracks","Align two recordings in time, then add them to make a mixture. Save both originals as reference tracks for training.","I worked on the data generation process in experiments with PyTorch and Asteroid. The waveform view shows how two signals add up at a single instant."],
        ["Drawing a sound","Our team presented the research on a poster. The diagram here shows two sources and their mixture on one timeline.","Look at the vertical line. One signal reaches a peak as the other hits a trough. The mixture is zero at that instant even though both sources have a nonzero value."]
      ])
    },
    {
      slug: 'gametrace',
      title: "GameTrace AI",
      type: t("游戏测试", "Game testing"),
      status: t("本地案例", "Local case"),
      time: "2026.12",
      role: t("选定测试方向 · AI 实现与联测", "Test focus selected by Enze · Implemented and tested by AI"),
      tools: "Python · FastAPI · MySQL · pytest",
      image: "assets/gametrace.svg",
      caption: t("两种结果 · 概念封面", "Two outcomes · Concept cover"),
      line: t("网络重试了一次，奖励也会多发一次吗？", "Can a network retry pay out a reward twice?"),
      tabs: t(["重复领取","核对流水","修复复验"], ["Retry","Ledger","Retest"]),
      parts: t([
        ["点了一次，发了两遍","今天的奖励是 100 枚金币。点下领取，网络卡了一下，客户端又把同一个请求发了一遍。背包里应该多出多少？","GameTrace AI 的每日奖励测试台用模拟账号复现这个场景。两次请求发生在同一天，请求号相同。点开「对照入账记录」，可以切换两种模式。"],
        ["背包里多出的 100 枚","账号从 1,000 枚开始，第一次到账后有 1,100 枚。在故障模式下，同一个请求重发后，余额变成了 1,200。","把请求号和流水放在一起看。只有一个请求号，账上却有两笔各 100 枚的收入。第二笔就是这次要找的差额。"],
        ["再发一次请求","换到修复模式，从相同的初始余额再试一遍。首次领取后余额是 1,100，重发后仍是 1,100，流水里只有一笔收入。","这个本地样例只检查同日、同一请求的重发。换到第二天正常领取，需要另设一个用例。"]
      ], [
        ["One tap, two requests","Today’s reward is 100 coins. You tap once, the connection stalls and the client retries. How many coins should appear in your wallet?","The GameTrace AI daily reward lab uses a simulated account. Both requests use the same ID on the same day. Open “Compare payouts” to switch between modes."],
        ["The extra 100 coins","The account starts at 1,000 coins and reaches 1,100 after the first claim. In fault mode, the retry brings the balance to 1,200.","Match the request ID to the ledger. There is one unique ID and two credits of 100 coins each. The second credit explains the extra coins."],
        ["Run the same retry again","In fixed mode, start with the same balance. The first claim brings it to 1,100. After the retry it is still 1,100, with one credit in the ledger.","This local example covers a same-day retry with the same request ID. A legitimate claim on the next day needs a separate test."]
      ])
    },
    {
      slug: 'skylark',
      title: t("Skylark 主题插件", "Skylark Theme"),
      type: t("界面设计", "Interface design"),
      time: "2026.10 — 2026.11",
      role: t("阅读排版与设置迁移需求", "Reading layout and settings transfer requirements"),
      tools: "JavaScript · CSS · DeepSeek Harness",
      image: "assets/skylark.svg",
      caption: t("Skylark · 三种主题预设的概念封面", "Concept cover for three Skylark presets"),
      line: t("保留壁纸的颜色，也让长段回答读起来轻松些。", "Long replies stay readable over a favorite wallpaper."),
      tabs: t(["设计缘起","主题预设","离线验证"], ["Design","Presets","Testing"]),
      parts: t([
        ["给长回答留一块安静的地方","我喜欢给聊天窗口换壁纸。短短几句话浮在画面上挺好看，等回答写满一屏，字就容易和背景混在一起。","我希望把壁纸构图、卡片的玻璃效果和阅读排版分开调。这个 DeepSeek Harness 主题插件就是为此设计的。这样一来，我可以改行距，又保留喜欢的壁纸位置。"],
        ["同一段话，三种读法","夜色玻璃沿用原来的正文排版。日间清透让背景更亮，专注阅读则加深遮罩，把行距调到 1.9 倍。点开「试读三种预设」，可以用同一段文字比较。","换预设时，壁纸文件和裁切位置都会保留。上一次的视觉设置也能撤销，重启后依然能找回来。"],
        ["装进一个干净的环境","在独立的 Windows DSH 0.2.1-rc.3 Web 环境中，离线测试覆盖了安装、预设切换、配置导入、撤销和卸载后重启。","这次记录对应 1.0.0-rc.1 本地候选版。Electron 桌面窗口、系统剪贴板和真实模型消息还需要另外验证。"]
      ], [
        ["Room for a long answer","I like to change the wallpaper in my chat window. A few lines can look great against it. When a reply fills the screen, the text starts to compete with the picture.","I wanted separate controls for the background crop, glass effect and typography. That idea shaped this DeepSeek Harness theme. I can adjust the line spacing and keep the wallpaper exactly where I want it."],
        ["One paragraph, three ways to read it","Night Glass inherits the app’s typography. Daylight lets more of the background through. Focus darkens the background and sets the line height to 1.9. Open “Try the presets” to compare the same paragraph in each.","Switching presets preserves the wallpaper and its crop. I can undo the last change to the visual settings, even after restarting."],
        ["A clean install","Tests in a fresh DSH 0.2.1-rc.3 Web profile on Windows covered offline installation, preset changes, import, undo and a restart after removal.","These checks cover local release candidate 1.0.0-rc.1. The Electron desktop window, system clipboard and live model responses still need separate testing."]
      ])
    }
  ];

  const plate = (tone,title,markup,credit) => `<div class="plate ${tone}">
    <small>${title}</small>${markup}<small>${credit}</small></div>`;
  const events = [
    [t('冷幽默回击','Dry comeback'),-6,8,0,0,0],
    [t('低头沉默','Stay quiet'),8,-5,-4,0,0],
    [t('认真回答','Answer earnestly'),-6,-6,0,0,8],
    [t('生气指责','Snap back'),-6,-6,10,0,-4]
  ];
  const storm = plate('choices','Persona Storm　 /　 Talk Show',
    `<b>${t('四种回答，五种变化','Four replies, five scores')}</b><div class="stats"><span></span>${['Cathy','Barbara','Dorothy','Edith','Florence'].map(n=>'<em>'+n+'</em>').join('')}
     ${events.map(([label,...changes])=>'<span>'+label+'</span>'+changes.map(n=>'<i class="'+(n>0?'plus':n<0?'minus':'nil')+'">'+(n>0?'+':'')+n+'</i>').join('')).join('')}</div>`,
    t('01 — 04　/　每行代表一次选择','01 — 04　/　One reply per row'));

  // Two detail pages follow each cover. Screenshots retain the original app language.
  const boards = [
    [
      ['../v4/assets/unity.webp', t('Unity 工程截图 · 调度、音频和面部组件','Unity screenshot · Scheduling, audio and facial animation')],
      ['../v4/assets/pad.webp', t('Unity 工程截图 · PAD 情绪参数与形变映射','Unity screenshot · PAD values and blend shapes')]
    ],
    [
      [storm,t('脱口秀 · 据原游戏事件配置重绘','Talk show · Scores from the original game event')],
      [plate('range','Persona Storm　 /　 Barbara',
        '<b>84 → <em>92</em></b><div class="ruler"><span>10</span><span>50</span><span>90</span><i></i></div><p>'+t('回击 +8　/　超过上限 2 点','Comeback +8　/　Two over the limit')+'</p>',
        t('NEXT DAY　 /　 风暴来临','NEXT DAY　/　A storm breaks')),
        t('轮换判定 · 假设情境，按实际规则计算','A hypothetical turn using the game’s rules')]
    ],
    [
      ['../v4/assets/editor.webp',t('Comfy Workbench 原版表单 · 示例输入','Comfy Workbench · Sample inputs in the original editor')],
      [plate('recipe','CelFrame　 /　 A — D',
        t('<b>四版试稿</b><p>基础词　/　加细节</p><div><em>A　B</em>　LoRA 开</div><div><em>C　D</em>　LoRA 关</div>',
          '<b>Four studies</b><p>Base　/　With details</p><div><em>A　B</em>　LoRA on</div><div><em>C　D</em>　LoRA off</div>'),
        t('固定底模、画幅、采样和种子','Same model, size, sampler and seed')),
        t('2.0 试稿 · 提示词与 LoRA 对照','2.0 studies · Prompts and LoRA')]
    ],
    [
      [plate('script','Dialogue　 /　 01',
        t('<p>原句　模型在测试集上表现更好。</p><div><em>A</em> 新模型的分数更高了。</div><div><em>B</em> 两次用的是同一份测试集吗？</div><div><em>A</em> 得先核对这一点，才能比较。</div>',
          '<p>The model did better on the test set.</p><div><em>A</em> The new model scored higher.</div><div><em>B</em> Was it the same test set?</div><div><em>A</em> Let’s check before we compare them.</div>'),
        'Speaker A　 /　 Speaker B'),
        t('双人台本 · 为说明方法编写的例句','A two-voice script written for this example')],
      [plate('script','Dialogue　 /　 02',
        t('<b>哪一句要保留？</b><div><s>准确率提高了。</s></div><div><em>在这组测试样本上，</em><br>准确率提高了。</div>',
          '<b>Which line stays?</b><div><s>Accuracy went up.</s></div><div>Accuracy went up<br><em>on this test set.</em></div>'),
        t('校听　 /　 检查适用范围','Review　 /　 Check the scope')),
        t('改写示例 · 给结论补回限定条件','Restoring a missing qualification')]
    ],
    [
      [plate('recipe sources','SURF 2024　/　01',
        t('<b>两条声轨，一份样本</b><div><em>A</em> 第一条原声</div><div><em>B</em> 第二条原声</div><div><em>A + B</em> 混合后作为输入</div>',
          '<b>Two tracks, one example</b><div><em>A</em> First source</div><div><em>B</em> Second source</div><div><em>A + B</em> Input mixture</div>'),
        t('训练时保留 A、B 作为参考','A and B are the training targets')),
        t('训练数据 · 混合样本的构成示意','Training data · Building a mixture')],
      [plate('recipe sources','SURF 2024　/　02',
        t('<b>声音去哪了？</b><div><em>A</em> 采样值　＋0.6</div><div><em>B</em> 采样值　－0.6</div><div><em>A + B</em> 这一刻恰好为零</div>',
          '<b>Where did the sound go?</b><div><em>A</em> Sample +0.6</div><div><em>B</em> Sample −0.6</div><div><em>A + B</em> Zero at this instant</div>'),
        t('同一时刻　/　相反方向','Same instant　/　Opposite signs')),
        t('波形抵消 · 单个采样点的算例','Cancellation at a single sample')]
    ],
    [
      [plate('script trace',t('GameTrace AI　/　故障模式','GameTrace AI　/　Fault mode'),
        t('<b>一个请求号</b><div><em>00</em> 初始余额　1,000</div><div><em>01</em> 首次领取　1,100</div><div><em>02</em> 同日重发　1,200</div>',
          '<b>One request ID</b><div><em>00</em> Start　1,000</div><div><em>01</em> Claim　1,100</div><div><em>02</em> Retry　1,200</div>'),
        t('两笔入账　/　每笔 100','Two credits　/　100 each')),
        t('模拟账号 · 同一请求两次入账','Simulated account · Two credits for one request')],
      [plate('script trace',t('GameTrace AI　/　修复模式','GameTrace AI　/　Fixed mode'),
        t('<b>重发后的余额</b><div><em>01</em> 首次领取　1,100</div><div><em>02</em> 同日重发　1,100</div><p>共一笔入账。</p>',
          '<b>After the retry</b><div><em>01</em> Claim　1,100</div><div><em>02</em> Retry　1,100</div><p>One credit in total.</p>'),
        t('同日　/　同一请求号','Same day　/　Same ID')),
        t('模拟账号 · 重发不再多发奖励','Simulated account · No extra payout')]
    ],
    [
      ['assets/skylark-overview.webp',t('项目原图 · 抽象背景与设置抽屉，示例对话','Original project preview · Settings and sample text in Chinese')],
      [plate('script install','Skylark　 /　 1.0.0-rc.1',
        t('<b>离线验收</b><div><em>01</em> 独立环境离线安装</div><div><em>02</em> 导入配置，再撤销</div><div><em>03</em> 卸载后重启检查</div>',
          '<b>Offline checks</b><div><em>01</em> Install in a fresh profile</div><div><em>02</em> Import settings and undo</div><div><em>03</em> Uninstall and restart</div>'),
        'Windows　/　DSH Web 0.2.1-rc.3'),
        t('本地候选版 · 摘自 Web 环境验收记录','Local release candidate · Web profile checks')]
    ]
  ];
  const timing = `<button class="timing" data-replay aria-label="${t('从文本进入主流程开始，重播设置表情和发出语音播放指令的时间差','Replay the expression and playback calls from the moment text enters the pipeline')}">
    <span>0 s ${t('文本','Text')}</span><span>2.09 s ${t('设置表情','Expression')}</span><span>4.44 s ${t('播放指令','Play request')}</span>
    <i></i><b>${t('重播时序','Replay timeline')} →</b>
  </button>`;

  if (window.panelroam) {
    projects.push(window.panelroam.project);
    boards.push(window.panelroam.boards);
  }
  const count = projects.length;
  document.querySelectorAll('[data-work-count]').forEach(node => {
    node.textContent = String(count).padStart(2,'0');
    node.setAttribute('aria-label',t(count+' 项作品',count+' projects'));
  });
  window.skylarkCatalogue = { count, projects, partLabels, events, boards, timing };
})();
