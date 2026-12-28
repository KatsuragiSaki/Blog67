---
title: 关于求生之路2服务器 motd（今日消息）与 host 的自定义方法
categories:
  - Guides
tags:
  - l4d2
  - gaming
  - server
cover: '/img/motd.jpg'
abbrlink: 26042
date: 2022-12-20 08:07:35
updated: 2026-12-28 05:45:00
---

# 基本概念

在《求生之路 2》（Left 4 Dead 2）专用服务器中，有两个用于展示服务器信息的配置文件，默认位于服务端的 `left4dead2/` 目录下：

- **`motd.txt`**（Message of the Day）：玩家进入服务器时弹出的欢迎/公告窗口。
- **`host.txt`**：游戏界面右上角（或记分板处）显示的服务器横幅图片/标题区。

## 避免被更新覆盖

Valve 推送服务端更新时可能会重置默认的 `motd.txt` 和 `host.txt`。建议在 `left4dead2/cfg/server.cfg` 中自定义文件名并显式开启 MOTD：

```cfg
motd_enabled "1"
motdfile "mymotd.txt"
hostfile "myhost.txt"
```

之后在 `left4dead2/` 目录下新建并编辑 `mymotd.txt` 和 `myhost.txt` 即可（文件名建议不要带空格）。

---

# 支持的内容类型与协议限制

`motd` / `host` 文件支持两种内容形式：

1. **纯文本**：直接将文字写入 `mymotd.txt` / `myhost.txt` 即可。
2. **HTML 外链（推荐）**：在文件中**只写入一行指向外部 HTML 页面的 URL**，由游戏客户端内置浏览器加载渲染。

> **协议与长度限制**：
> - L4D2 所使用的起源引擎（Source Engine）内置网页渲染组件较老，对现代 SSL/TLS 证书和 `https://` 兼容性很差，**通常仅能稳定加载明文 `http://` 链接**。
> - 因此，像 **GitHub Pages** 或多数公共图床这类**强制跳转 HTTPS（301 + HSTS）**的托管服务，目前基本已无法在 L4D2 中正常显示。
> - 链接本身建议尽量简短（避免超过 255 字符的引擎缓冲区限制），且不要直接填裸图片地址（旧版渲染器常出现缩放异常或截断），应使用 HTML 页面包裹图片。

---

# 使用自建 HTTP 服务部署 HTML（以 Nginx 为例）

最稳定的方式是利用云服务器（或与游戏服同机）通过 Nginx / Apache 提供纯 `http://` 静态页面服务。

## 1. 准备 HTML 页面

将展示用的图片与 HTML 放在同一目录下（图片建议横纵比接近 `2:1`，例如 `1440×720`）。

`motd.html` 模板示例（`host.html` 同理）：

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Server MOTD</title>
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #000;
      overflow: hidden;
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  </style>
</head>
<body>
  <img src="motd.png" alt="Server MOTD">
</body>
</html>
```

> 注：如果 `motd.png` 与 `motd.html` 放在服务器同一目录下，直接写相对路径 `src="motd.png"` 即可，无需硬编码 IP 或域名。

## 2. 安装并配置 Nginx（以 Debian / Ubuntu 为例）

登录服务器后更新软件源并安装 Nginx：

```bash
sudo apt update
sudo apt install nginx
```

确保服务器防火墙及云厂商安全组已放行 **TCP 80 端口**（如使用其他端口如 `8080`，后续 URL 需带上端口号）。在浏览器中访问 `http://你的服务器IP`，看到 Nginx 默认欢迎页即表示服务启动正常。

## 3. 上传文件并写入服务器配置

1. 将准备好的 `motd.html`、`host.html` 以及对应的图片文件上传至 Nginx 默认静态目录 `/var/www/html/`（可通过 SFTP / `scp` 上传）。
2. 在浏览器中先访问 `http://你的服务器IP/motd.html`，确认页面能通过 **纯 HTTP（未被强制跳到 HTTPS）** 正常打开。
3. 编辑游戏服务端的 `left4dead2/mymotd.txt`，仅写入一行地址：

```text
http://你的服务器IP/motd.html
```

`myhost.txt` 同理写入 `http://你的服务器IP/host.html`，重启游戏服务器即可生效。

---

# 常见问题排查

- **进服后 MOTD 窗口空白**：
  1. 检查 URL 是否为 `http://`，以及服务器是否配置了“HTTP 强制跳转 HTTPS”；
  2. 检查是否被客户端已订阅的**创意工坊（Workshop）Mod**干扰——L4D2 存在已知客户端问题，部分 Mod 会导致 MOTD 无法渲染，可先禁用 Mod 后测试。
- **浏览器打不开静态页**：检查云服务器安全组、系统防火墙（`ufw` / `firewalld`）以及 Nginx 服务状态（`systemctl status nginx`）。
