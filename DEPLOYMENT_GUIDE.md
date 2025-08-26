# GitHub Pages 部署指南

## 步骤一：创建GitHub仓库

1. 访问 [GitHub.com](https://github.com) 并登录您的账号
2. 点击右上角的 "+" 按钮，选择 "New repository"
3. 填写仓库信息：
   - Repository name: `hongkong-website`
   - Description: `香港旅游指南网站 - 包含太平山顶、维多利亚港和迪士尼乐园的一日游指南`
   - 选择 Public（公开）
   - 勾选 "Initialize this repository with a README"
4. 点击 "Create repository"

## 步骤二：上传代码到GitHub

### 方法一：使用Git命令行
```bash
# 进入项目目录
cd d:\Trae CN\hongkong-website

# 初始化Git仓库
git init

# 添加所有文件
git add .

# 提交更改
git commit -m "Initial commit: Hong Kong travel website"

# 添加远程仓库（替换 YOUR_USERNAME 为您的GitHub用户名）
git remote add origin https://github.com/YOUR_USERNAME/hongkong-website.git

# 推送代码到GitHub
git push -u origin main
```

### 方法二：使用GitHub Desktop
1. 下载并安装 [GitHub Desktop](https://desktop.github.com/)
2. 打开GitHub Desktop，选择 "File" → "Add Local Repository"
3. 选择 `d:\Trae CN\hongkong-website` 文件夹
4. 填写提交信息并提交更改
5. 点击 "Publish repository" 推送到GitHub

### 方法三：网页直接上传
1. 在GitHub仓库页面，点击 "Add file" → "Upload files"
2. 拖拽 `d:\Trae CN\hongkong-website` 文件夹中的所有文件到上传区域
3. 点击 "Commit changes"

## 步骤三：启用GitHub Pages

1. 在GitHub仓库页面，点击 "Settings" 标签
2. 在左侧菜单选择 "Pages"
3. 在 "Source" 部分，选择 "Deploy from a branch"
4. 在 "Branch" 下拉菜单中，选择 "main" 分支
5. 点击 "Save"
6. 等待几分钟，您的网站将在 `https://YOUR_USERNAME.github.io/hongkong-website` 上线

## 网站功能

- ✅ 响应式设计，支持手机和电脑访问
- ✅ 香港主要景点介绍（太平山顶、维多利亚港、迪士尼乐园）
- ✅ 一日游行程规划和时间轴
- ✅ 高德地图路线链接
- ✅ 旅游小贴士和建议
- ✅ 404错误页面

## 自定义域名（可选）

如果您有自己的域名：
1. 在域名注册商处添加CNAME记录，指向 `YOUR_USERNAME.github.io`
2. 在GitHub Pages设置中填写您的自定义域名
3. 在项目根目录创建 `CNAME` 文件，内容为您的域名

## 技术支持

如果遇到问题：
- 检查GitHub Pages构建状态
- 确保所有文件路径正确
- 验证HTML和CSS语法

您的香港旅游网站现在已准备好向全世界展示！