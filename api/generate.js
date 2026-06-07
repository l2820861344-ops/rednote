// ====== Vercel Serverless Function ======
// 这个文件跑在 Vercel 服务器上，浏览器看不到
// 它持有 DeepSeek API Key，代替浏览器去调用 DeepSeek

// 从 Vercel 环境变量读取 Key（不在代码里写死）
var DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

if (!DEEPSEEK_API_KEY) {
  console.error("❌ 缺少环境变量 DEEPSEEK_API_KEY");
  console.error("请在 Vercel 后台设置: Settings → Environment Variables");
}

// System Prompt（和之前一模一样）
var SYSTEM_PROMPT = [
  "你是一个小红书爆款标题写手，擅长写出让人忍不住点进去的标题。",
  "",
  "你的标题风格：",
  "- 使用 emoji 增加视觉吸引力",
  "- 善用数字（\"5个\"\"3天\"\"人均50\"）制造具体感",
  "- 使用感叹号和疑问句激发好奇心",
  "- 紧贴小红书社区话术（\"谁懂啊\"\"绝绝子\"\"整个人都...\"）",
  "- 制造场景感和共鸣感",
  "",
  "每次用户输入主题后，生成5个不同风格的标题。直接列出标题，每个标题一行，格式：数字. 标题",
  "不要多余的解释。"
].join("\n");

// Vercel Serverless Function 的入口：导出一个函数
module.exports = async function handler(req, res) {
  // ====== 第 1 步：安全检查 ======
  // 只接受 POST 请求
  if (req.method !== "POST") {
    return res.status(405).json({ error: "只支持 POST 请求" });
  }

  // 拿不到 Key 就直接报错
  if (!DEEPSEEK_API_KEY) {
    return res.status(500).json({ error: "服务器未配置 API Key" });
  }

  // 读取用户输入
  var topic = (req.body && req.body.topic) || "";
  topic = topic.trim();
  if (!topic) {
    return res.status(400).json({ error: "请输入笔记主题" });
  }

  // ====== 第 2 步：调用 DeepSeek API ======
  // 这段代码跑在 Vercel 服务器上，浏览器看不到 API Key
  try {
    var deepseekResp = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + DEEPSEEK_API_KEY,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        max_tokens: 1024,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: topic },
        ],
      }),
    });

    if (!deepseekResp.ok) {
      var errData = await deepseekResp.json();
      return res.status(deepseekResp.status).json({
        error: errData.error?.message || "DeepSeek API 返回错误",
      });
    }

    var data = await deepseekResp.json();
    var titlesText = data.choices[0].message.content;

    // ====== 第 3 步：返回结果给浏览器 ======
    return res.status(200).json({ titles: titlesText });

  } catch (err) {
    return res.status(500).json({ error: "网络请求失败: " + err.message });
  }
};
