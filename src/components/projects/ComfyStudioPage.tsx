import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import '../../styles/comfy-studio.css'

const workflows = [
  ['anima.standard.v1', 'Anima · 常规文字生图', '从提示词到图像的标准生成路径。'],
  ['anima.hq-2x.v1', 'Anima · 2× 精修', '文字生成后继续精修；不是对任意历史图点击超分。'],
  ['animagine.standard.v1', 'Animagine · 文字生图', '比较不同模型表现与标签式提示词。'],
  ['larkie.img2img.v1', '拉琪 · 图生图', '通过参考图测试原创角色的身份保持。'],
  ['larkie.incontext.v1', '拉琪 · 上下文参考', '生成链路已跑通；身份、服装与星环还原未通过视觉验收。'],
]

const steps = [
  ['请求', '工作流、提示词、seed 与参考图'],
  ['校验', '参数范围、参考图与工作流哈希'],
  ['提交', '发送到用户管理的 ComfyUI Desktop'],
  ['状态', '排队、运行、完成或失败'],
  ['留存', '原图、参数与任务 manifest'],
]

const projectIndex = '/#work/workbench/1'
export function ComfyStudioPage() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#studio-workflows') {
      const workflowsDetail = document.querySelector<HTMLDetailsElement>('.studio-case__appendix details')
      if (workflowsDetail) workflowsDetail.open = true
    }
  }, [hash])

  return (
    <main className="studio-case" id="studio-top">
      <div className="studio-case__wrap">
        <div className="studio-case__topline">
          <Link className="studio-case__back" reloadDocument to={projectIndex}>
            <ArrowLeft size={16} aria-hidden="true" /> 查看 CelFrame
          </Link>
          <p>CASE STUDY <span aria-hidden="true">/</span> LOCAL AI TOOLING</p>
        </div>

        <header className="studio-case__hero">
          <div className="studio-case__intro">
            <h1><span>Cel</span><span>Frame</span></h1>
            <div className="studio-case__intro-copy">
              <p className="studio-case__project-name">动漫角色工作台 · 原 Comfy Workbench</p>
              <p className="studio-case__lead">同一个角色，<br />四种画法。</p>
              <p>固定底模、画幅、采样设置和种子，交叉切换细节提示词和 LoRA。对照试稿时，可以回看每一张的参数。</p>
            </div>
          </div>
          <dl className="studio-case__contribution">
            <div><dt><span>01</span> 起点</dt><dd>多个入口各存一份节点图，容易出现版本漂移，也难以追溯图片如何生成。网页、CLI 与热文件夹复用核心，Agent 按工作流、预设与操作说明接入。</dd></div>
            <div><dt><span>02</span> 任务记录</dt><dd>工作流版本、参数和输出一起保存。回看某次任务，就能找到那一版角色的生成条件。</dd></div>
            <div><dt><span>03</span> AI 协作与上游</dt><dd>借助 Codex / DSH 完成工程实现与验证。生成依赖 ComfyUI 与上游模型，Agent 接入复用官方 MCP 和插件；未自研基础生成模型。</dd></div>
          </dl>
          <div className="studio-case__snapshot-heading">
            <p>CelFrame 2.1 RC1 · 本机验证</p>
            <time dateTime="2026-12-20">2026.12.20</time>
          </div>
          <dl className="studio-case__snapshot" aria-label="2026年12月20日版本验证">
            <div><dt>本机测试通过</dt><dd>367<span>项</span></dd></div>
            <div><dt>跳过</dt><dd>1<span>项</span></dd></div>
            <div><dt>浏览器通过</dt><dd>6<span>/ 6</span></dd></div>
            <div><dt>复核旧稿</dt><dd>21<span>张</span></dd></div>
          </dl>
          <p className="studio-case__snapshot-note">Windows · Python 3.13。浏览器检查覆盖三种屏幕尺寸，在线请求使用模拟响应。试稿来自 2.0 版。<a href="#studio-evidence">查看结果与限制 <ArrowRight size={14} aria-hidden="true" /></a></p>
        </header>

        <nav className="studio-case__contents" aria-label="项目详情目录">
          <a href="#studio-workbench"><span>01</span> 工作台</a>
          <a href="#studio-decisions"><span>02</span> 工程取舍</a>
          <a href="#studio-evidence"><span>03</span> 结果与限制</a>
          <a href="#studio-appendix"><span>04</span> 技术附录</a>
        </nav>

        <section className="studio-case__workbench" id="studio-system" aria-labelledby="studio-workbench">
          <div className="studio-case__section-heading">
            <p className="studio-case__eyebrow">01 / WORKBENCH</p>
            <h2 id="studio-workbench">从请求到结果，<br />都能回看。</h2>
          </div>
          <figure>
            <img src="/images/projects/comfyui-agent-studio/workbench-marin-offline-v1.webp" alt="星夜绘图室工作台界面：左侧为工作流与参数表单，右侧预览已批准的海梦 AI 同人评测图" width={1440} height={1050} decoding="async" />
            <figcaption><span>FIG. 01 / 旧版工作台</span><span>Comfy Workbench 离线界面。海梦样例用于同人技术评测。</span></figcaption>
          </figure>
        </section>

        <section className="studio-case__section" aria-labelledby="studio-decisions">
          <div className="studio-case__section-heading">
            <p className="studio-case__eyebrow">02 / DECISIONS</p>
            <h2 id="studio-decisions">可靠性，从取舍开始。</h2>
          </div>
          <div className="studio-case__decision-grid">
            <article>
              <p className="studio-case__decision-label">WORKFLOW INTEGRITY</p>
              <h3>用版本与哈希，识别工作流漂移。</h3>
              <p>注册表记录 ID、版本、SHA-256 和参数绑定。提交前校验内容与节点输入，在深拷贝上写入参数，并将版本和哈希留在任务记录中。</p>
              <p className="studio-case__tradeoff"><strong>代价：</strong>修改工作流时必须同步维护映射。哈希能识别内容变化，不能证明视觉质量，也不能替代远端插件版本核对。</p>
            </article>
            <article>
              <p className="studio-case__decision-label">TASK CONTINUITY</p>
              <h3>重启后恢复观察，避免重复提交。</h3>
              <p>保存任务 ID、远端 prompt ID 与状态历史，通过临时文件替换写入记录。工作台重启后查询 ComfyUI 的历史与队列，接续观察已有任务。</p>
              <p className="studio-case__tradeoff"><strong>代价：</strong>文件原子替换不等于跨进程事务；远端接受请求到本地保存响应之间仍有窗口，不能保证恰好一次提交。恢复依赖远端历史，观察超时也不代表生成已停止。</p>
            </article>
          </div>
        </section>

        <section className="studio-case__section" id="studio-results" aria-labelledby="studio-evidence">
          <div className="studio-case__section-heading">
            <p className="studio-case__eyebrow">03 / EVIDENCE</p>
            <h2 id="studio-evidence">跑通之后，继续验收。</h2>
          </div>
          <div className="studio-case__evidence-copy">
            <p>2.0 版在本机为三位原创角色留下了 21 张试稿。2.1 RC1 逐项核对了这批图与任务记录，没有重新出图。</p>
            <p>这次测试覆盖离线指令、设置和历史回放。在线模型预览使用模拟响应，自选 LoRA 的新组合还没有实机出图。下面保留旧版同人样例，供对照构图和人物细节。</p>
          </div>

          <section className="studio-case__fan" aria-labelledby="studio-fan-title">
            <figure className="studio-case__fan-image">
              <img src="/images/projects/comfyui-agent-studio/marin-hq-v1.webp" alt="AI 生成的喜多川海梦同人评测图：金发粉色发梢、白色针织衫，背景为晴日城市街道" width={1280} height={1920} loading="lazy" decoding="async" />
              <figcaption>FIG. 02 / AI 生成 · Anima 2× 精修<br />经人工选定展示</figcaption>
            </figure>
            <div className="studio-case__fan-copy">
              <p className="studio-case__eyebrow">VISUAL BENCHMARK</p>
              <h3 id="studio-fan-title">喜多川海梦 · 同人技术评测</h3>
              <p>观察金发与粉色渐变、针织纹理、城市日光及角色特征。</p>
              <p className="studio-case__visual-limit"><strong>本次输出的偏差</strong>采用蹲姿，未遵循站立全身构图，人物比例也有夸张。</p>
              <p className="studio-case__rights"><strong>Fan Character Benchmark / 非商业同人技术评测</strong>角色及原作权利归各自权利人所有。本站图片为本地生成模型的技术测试结果，与原作者、动画制作方及版权方无隶属或背书关系。</p>
            </div>
          </section>
        </section>

        <section className="studio-case__section studio-case__appendix" id="studio-workflows" aria-labelledby="studio-appendix">
          <div className="studio-case__section-heading">
            <p className="studio-case__eyebrow">04 / TECHNICAL NOTES</p>
            <h2 id="studio-appendix">进一步检查。</h2>
          </div>
          <details>
            <summary>旧版 · 5 条工作流与客户端接入</summary>
            <div className="studio-case__detail-body">
              <div className="studio-case__workflow-list">
                {workflows.map(([id, name, description]) => <article key={id}><h3>{name}</h3><p>{description}</p><code>{id}</code></article>)}
              </div>
              <h3>入口与运行边界</h3>
              <p>Codex 使用官方 comfy-mcp，DSH 使用官方 dsh-comfyui 插件与版本化预设。DSH 的项目 manifest 由 Agent 补录，插件不会自动写入。</p>
              <p>CLI、热文件夹与 FastAPI 本地网页复用项目核心。工作台提供参考图上传、多图画廊、历史筛选、任务取消和参数、提示词复制。ComfyUI Desktop 负责实际生成，始终由用户管理。</p>
              <p>Comfy Workbench v0.1 测试版需要源码安装和手动配置；模型、参考图、运行历史和完整参考节点不随仓库提供。五条链路需要各自的模型与节点，不能假设新克隆后全部开箱即用；图生图链路只支持一张参考图，多张会明确拒绝。</p>
              <p className="studio-case__stack">技术栈：Python、Pydantic、HTTPX、Typer、ComfyUI、MCP、FastAPI、Jinja、JavaScript、SSE。</p>
            </div>
          </details>
          <details>
            <summary>任务轨迹与记录约定</summary>
            <div className="studio-case__detail-body">
              <ol className="studio-case__steps">{steps.map(([title, text]) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}</ol>
              <p>记录包括工作流版本与哈希、prompt、参数、seed、参考图哈希、输出路径和错误。它们支持追溯与比较，不承诺跨硬件、模型版本逐像素复现。失败和未采用的结果同样保留。</p>
              <p>哈希漂移的离线示例只修改隔离的示例图，不触碰生产工作流。替身后端测试覆盖重启查询、不误取消与部分输出保留，与真实 GPU 验收分开记录。</p>
            </div>
          </details>
          <details>
            <summary>2.1 RC1 验证与旧版记录</summary>
            <div className="studio-case__detail-body">
              <h3>2026.12.20 · CelFrame 2.1 RC1</h3>
              <p>本机回归 367 项通过，跳过 1 项其他平台的测试。浏览器在 1440、390 和 320 像素宽度下分别检查 Demo 和模拟设置，6 组均通过。</p>
              <p>早期 Comfy Workbench 的 <a href="https://github.com/znzky04/comfy-workbench/actions/runs/40302324701" target="_blank" rel="noreferrer">历史 CI 记录</a> 单独保留，范围仅限当时的离线检查。</p>
              <h3>旧版 · 浏览器与生成记录</h3>
              <p>此前的工作台浏览器验收覆盖桌面 1440px、手机 390px、上传、筛选、弹窗、减少动画偏好与零 JS 错误。真实网页双图测试记录了 seed 0 / 1、两张不同输出与完成状态。这些是既有工程证据，本页调整未重跑生图验收。</p>
              <h3>旧版记录的限制</h3>
              <ul>
                <li>DSH v0.1.2 输出前缀已通过插件函数验证，新预设的 UI 重导入尚未执行。</li>
                <li>SSE 提供任务阶段状态，尚无逐采样步的数字百分比。</li>
                <li>部分旧记录未保存实际默认负面词，工作台标记为未知，不按当前默认值补造历史。</li>
                <li>Linux 离线 CI 不等于 Linux GPU 验收；全新电脑的安装到首次生图仍需独立验证。</li>
              </ul>
              <h3>旧版角色评估的范围</h3>
              <p>三组原创角色用于观察精修与设计遵循：海洋星象祭司关注材质细节，蒸汽朋克工匠、赛博剑士保留服装、发长及肤色偏差。拉琪的两条参考路径比较身份保持，in-context 尚未通过视觉验收。三组同人角色任务单独比较模型与提示词路径，独立于原创作品展示。</p>
            </div>
          </details>
        </section>

        <section className="studio-case__section studio-case__source" aria-labelledby="studio-source">
          <div>
            <p className="studio-case__eyebrow">SOURCE & ACCESS</p>
            <h2 id="studio-source">旧版源码</h2>
            <p>公开仓库对应早期的 Comfy Workbench，包含 Python 核心、测试、安装说明和无需 GPU 的离线示例，可以直接克隆。离线示例演示参数绑定、记录重载与哈希漂移，不连接 ComfyUI，也不生成图片。</p>
            <a className="studio-case__read" href="https://github.com/znzky04/comfy-workbench" target="_blank" rel="noreferrer">GitHub · Comfy Workbench 旧版 <ArrowRight size={17} aria-hidden="true" /></a>
            <p className="studio-case__license">自有工程代码采用 MIT。部分工作流来自网上下载，原作者未知、许可未确认，不纳入自有代码的 MIT 授权；模型、节点与图片各自的权利也不因此改变。<a href="https://github.com/znzky04/comfy-workbench/blob/main/THIRD_PARTY_NOTICES.md" target="_blank" rel="noreferrer">阅读第三方说明</a>。</p>
          </div>
          <div className="studio-case__closing">
            <p>工作台是单用户本地工具，ComfyUI Desktop 由用户管理。本站展示工程记录并链接公开源码，不提供在线生图或远程控制。</p>
            <Link className="studio-case__read" reloadDocument to={projectIndex}>查看 CelFrame <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
      </div>
    </main>
  )
}
