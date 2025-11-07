# Deployment Guide - GitHub Pages

## Automatic Deployment (Recommended)

This project is configured for automatic deployment to GitHub Pages using GitHub Actions.

### Setup Steps

1. **Initialize Git Repository** (if not already done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Kansas City Sky Visualizer"
   ```

2. **Create GitHub Repository**:
   - Go to https://github.com/new
   - Name it: `3dSolarSystemDipperVisualizer`
   - Don't initialize with README (we already have one)
   - Click "Create repository"

3. **Push to GitHub**:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/3dSolarSystemDipperVisualizer.git
   git branch -M main
   git push -u origin main
   ```

4. **Enable GitHub Pages**:
   - Go to your repository on GitHub
   - Click **Settings** → **Pages** (in left sidebar)
   - Under "Source", select **GitHub Actions**
   - The workflow will automatically deploy on push

5. **Access Your Site**:
   - After the GitHub Action completes (check the Actions tab)
   - Your site will be available at:
   - `https://YOUR_USERNAME.github.io/3dSolarSystemDipperVisualizer/`

### Important Configuration

The `vite.config.ts` has been updated with:
```typescript
base: '/3dSolarSystemDipperVisualizer/'
```

**If you use a different repository name**, update this in `vite.config.ts`:
```typescript
base: '/YOUR_REPO_NAME/'
```

## Manual Deployment (Alternative)

If you prefer manual deployment:

1. **Build the project**:
   ```bash
   npm run build
   ```

2. **Install gh-pages** (one-time):
   ```bash
   npm install -D gh-pages
   ```

3. **Add deploy script to package.json**:
   ```json
   "scripts": {
     "deploy": "gh-pages -d dist"
   }
   ```

4. **Deploy**:
   ```bash
   npm run deploy
   ```

## Troubleshooting

### Assets not loading (404 errors)
- Verify the `base` path in `vite.config.ts` matches your repository name
- Check that GitHub Pages is enabled in repository settings
- Ensure the deployment succeeded in the Actions tab

### Workflow fails
- Make sure GitHub Actions is enabled for your repository
- Check that the workflow has proper permissions (Settings → Actions → General)
- Review the error in the Actions tab

### Custom Domain
To use a custom domain:
1. Create a `CNAME` file in the `public/` directory with your domain
2. Configure DNS settings with your domain provider
3. Enable "Enforce HTTPS" in GitHub Pages settings

## Updating the Site

Simply push changes to the `main` branch:
```bash
git add .
git commit -m "Update description"
git push
```

The GitHub Action will automatically rebuild and deploy!

## Local Preview of Production Build

To test the production build locally:
```bash
npm run build
npm run preview
```

This will serve the built files at `http://localhost:4173/3dSolarSystemDipperVisualizer/`
