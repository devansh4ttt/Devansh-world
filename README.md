# Devansh Mishra | Digital Identity v6.0.0 (Dual-Surface Edition)

Two purposefully engineered interfaces in one zero-cost Cloudflare Workers build:
1. **Android App Surface ("Kinetic Pocket OS")** for tall phones, compact screens, landscape split-view, and foldables.
2. **Desktop Web Surface ("Swiss-Editorial Studio")** for laptops, desktop monitors, and ultrawides.

## Deploy Directly from Android Phone (Termux)

```bash
ZIP_FILE=$(ls -t ~/storage/downloads/Devansh-Digital-Identity-v6-Final*.zip | head -n 1)
echo "Using: $ZIP_FILE"
rm -rf ~/devansh-world-v6 && mkdir -p ~/devansh-world-v6
unzip -o "$ZIP_FILE" -d ~/devansh-world-v6
cd ~/devansh-world-v6/Devansh-Digital-Identity-v6-Final
bash push-from-termux.sh
```

Cloudflare Workers Free Tier runs `tsc --noEmit && vite build` automatically in the cloud and updates **https://devansh-world.web0studio.workers.dev**.
