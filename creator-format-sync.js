(function () {
  "use strict";

  const CATEGORY_MATCHERS = [
    { label: "页面设置", keywords: ["页边距", "页眉", "页脚", "装订线", "纸张", "A4", "页面设置"] },
    { label: "封面", keywords: ["封面", "外封", "论文题目", "题名", "学位论文"] },
    { label: "中文内封", keywords: ["内封", "学校代码", "学号", "密级", "题名页"] },
    { label: "英文内封", keywords: ["Times New Roman", "thesis", "dissertation", "英文题目", "英文内封"] },
    { label: "原创性声明与版权授权书", keywords: ["原创性声明", "版权", "授权书", "声明"] },
    { label: "中文摘要", keywords: ["中文摘要", "摘要", "摘 要", "关键词", "罗马数字"] },
    { label: "英文摘要", keywords: ["Abstract", "Key Words", "Keywords", "英文摘要"] },
    { label: "目录", keywords: ["目录", "悬挂缩进", "右端对齐"] },
    { label: "各级标题", keywords: ["一级标题", "二级标题", "三级标题", "四级标题", "五级标题", "标题"] },
    { label: "正文", keywords: ["正文", "首行缩进", "两端对齐", "行间距", "阿拉伯数字"] },
    { label: "图", keywords: ["图题", "图注", "图下", "图号", "插图"] },
    { label: "表", keywords: ["表题", "表注", "三线表", "表号", "表格"] },
    { label: "公式", keywords: ["公式", "公式编号", "LaTeX"] },
    { label: "结论", keywords: ["结论", "结 论"] },
    { label: "参考文献", keywords: ["参考文献", "[1]", "文献条目"] },
    { label: "附录", keywords: ["附录"] },
    { label: "攻读学位期间的学术成果", keywords: ["攻读", "学术成果", "成果", "学位期间", "已录用"] },
    { label: "致谢", keywords: ["致谢", "致 谢"] },
    { label: "答辩委员会名单", keywords: ["答辩委员会", "委员", "答辩"] },
  ];

  const RULE_SPLIT = /(?<=[。;；!?！？])\s+|\n+/;
  const MAX_RULES_PER_CATEGORY = 6;

  function ready(cb) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", cb, { once: true });
    } else {
      cb();
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(node, kind, html) {
    if (!node) return;
    node.className = "creator-preview-status";
    if (kind) node.classList.add(`is-${kind}`);
    node.innerHTML = html;
    node.classList.remove("hidden");
  }

  function setPanelState(panel, state) {
    if (!panel) return;
    panel.dataset.state = state;
    const upload = $("creatorPreviewUpload");
    const canvas = $("creatorPreviewCanvas");
    const reupload = $("creatorReuploadBtn");
    const title = $("creatorPreviewToolbarTitle");
    if (state === "preview") {
      upload && upload.classList.add("hidden");
      canvas && canvas.classList.remove("hidden");
      reupload && reupload.classList.remove("hidden");
      if (title) title.textContent = "Word 预览";
    } else {
      upload && upload.classList.remove("hidden");
      canvas && canvas.classList.add("hidden");
      reupload && reupload.classList.add("hidden");
      if (title) title.textContent = "上传格式范文 / 规范";
    }
  }

  async function readFileAsText(file) {
    const name = (file.name || "").toLowerCase();
    if (name.endsWith(".docx")) {
      if (!window.mammoth) {
        throw new Error("尚未加载 mammoth.js,无法解析 .docx,请检查网络或改上传 .txt。");
      }
      const buffer = await file.arrayBuffer();
      const result = await window.mammoth.extractRawText({ arrayBuffer: buffer });
      return result.value || "";
    }
    if (name.endsWith(".txt")) {
      return await file.text();
    }
    if (name.endsWith(".doc") || name.endsWith(".pdf")) {
      throw new Error(".doc 与 .pdf 暂未解析,请上传 .docx 或 .txt 格式以自动填充类目。");
    }
    return await file.text();
  }

  function splitRules(text) {
    if (!text) return [];
    return text
      .split(RULE_SPLIT)
      .map((line) => line.trim())
      .filter((line) => line.length > 4 && line.length < 220);
  }

  function findRulesForCategory(rules, keywords) {
    const hits = new Set();
    for (const keyword of keywords) {
      const lowered = keyword.toLowerCase();
      for (const rule of rules) {
        if (rule.toLowerCase().includes(lowered)) {
          hits.add(rule);
          if (hits.size >= MAX_RULES_PER_CATEGORY) break;
        }
      }
      if (hits.size >= MAX_RULES_PER_CATEGORY) break;
    }
    return Array.from(hits);
  }

  function getCategoryDetails() {
    const list = document.querySelectorAll("#creatorCategoryList details.creator-section");
    const map = new Map();
    list.forEach((node) => {
      const strong = node.querySelector("summary .creator-card-main strong");
      if (!strong) return;
      const label = strong.textContent.trim();
      if (label) map.set(label, node);
    });
    return map;
  }

  function applyRulesToCategory(details, rules) {
    const list = details.querySelector(".creator-rule-list");
    if (!list) return false;
    list.innerHTML = "";
    rules.forEach((rule) => {
      const li = document.createElement("li");
      li.className = "creator-rule-added";
      li.textContent = rule;
      list.appendChild(li);
    });
    details.classList.add("is-chat-updated");
    return true;
  }

  function applyParsedDocument(text) {
    const rules = splitRules(text);
    const map = getCategoryDetails();
    let matchedCount = 0;
    let categoriesCovered = 0;

    CATEGORY_MATCHERS.forEach((entry) => {
      const details = map.get(entry.label);
      if (!details) return;
      const hits = findRulesForCategory(rules, entry.keywords);
      if (hits.length) {
        applyRulesToCategory(details, hits);
        matchedCount += hits.length;
        categoriesCovered += 1;
      }
    });

    return { matchedCount, categoriesCovered, total: CATEGORY_MATCHERS.length };
  }

  function updatePreviewDoc(file, text) {
    const titleNode = $("creatorPreviewDocTitle");
    const kickerNode = $("creatorPreviewDocKicker");
    const bodyNode = $("creatorPreviewDocBody");
    if (titleNode) titleNode.textContent = file.name || "已上传格式范文";
    if (kickerNode) kickerNode.textContent = "FORMULATOR · 已识别格式";
    if (bodyNode) {
      bodyNode.innerHTML = "";
      const heading = document.createElement("h4");
      heading.textContent = "文档摘要";
      bodyNode.appendChild(heading);
      const summary = (text || "").slice(0, 600).split(/\n+/).filter(Boolean);
      const sample = summary.length ? summary : ["未能从文件中提取到可显示的文本预览。"];
      sample.slice(0, 6).forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        bodyNode.appendChild(p);
      });
    }
  }

  async function handleFile(file) {
    const status = $("creatorPreviewStatus");
    if (!file) return;
    setStatus(status, "", `<strong>正在解析</strong><span>${file.name} (${Math.round(file.size / 1024)} KB)</span>`);
    try {
      const text = await readFileAsText(file);
      if (!text || !text.trim()) {
        setStatus(status, "error", `<strong>解析失败</strong><span>未能从文件中提取文本,请确认文档非空或改用 .docx。</span>`);
        return;
      }
      const result = applyParsedDocument(text);
      updatePreviewDoc(file, text);
      setPanelState($("creatorPreviewPanel"), "preview");
      setStatus(
        status,
        "success",
        `<strong>已同步到 ${result.categoriesCovered} / ${result.total} 个类目</strong><span>共识别 ${result.matchedCount} 条规则,可继续在中间面板调整或在右侧对话补充。</span>`
      );
    } catch (error) {
      setStatus(status, "error", `<strong>解析失败</strong><span>${(error && error.message) || error}</span>`);
    }
  }

  function bindDropzone(dropzone, input) {
    if (!dropzone || !input) return;
    ["dragenter", "dragover"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("is-dragover");
      });
    });
    dropzone.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files[0]) {
        input.files = dt.files;
        handleFile(dt.files[0]);
      }
    });
    input.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleFile(file);
    });
  }

  function bindReupload(button) {
    if (!button) return;
    button.addEventListener("click", () => {
      const input = $("creatorPreviewFileInput");
      if (input) input.value = "";
      setPanelState($("creatorPreviewPanel"), "upload");
      const status = $("creatorPreviewStatus");
      if (status) {
        status.classList.add("hidden");
        status.innerHTML = "";
      }
    });
  }

  ready(() => {
    setPanelState($("creatorPreviewPanel"), "upload");
    bindDropzone($("creatorPreviewDropzone"), $("creatorPreviewFileInput"));
    bindReupload($("creatorReuploadBtn"));
  });
})();
