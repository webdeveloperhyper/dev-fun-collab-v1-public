# Dev Fun Collab - VRM Avatar Dialogue Demo

A 3D dialogue system featuring two VRM avatars having an animated conversation.

## Features

- 🎭 Two VRM avatars with smooth animations
- 💬 Automated dialogue system with speech bubbles
- 🎨 VRMA gesture animations (peace sign, spin, wave, etc.)
- 😊 Facial expressions (happy, blinking, mouth movement)
- 👂 Listening behavior (nodding when other avatar speaks)
- 🎬 "To Be Continued" ending screen

## Tech Stack

- **Next.js** - React framework
- **Three.js** - 3D rendering
- **@pixiv/three-vrm** - VRM avatar support
- **React Three Fiber** - React renderer for Three.js
- **Tailwind CSS** - Styling

## Getting Started

### 1. Download Animation Files

The VRMA animation files are not included in this repo.
Download them from Booth and place them in the `/public` folder:

👉 **[Download VRMA animations from Booth](https://booth.pm/en/items/5512385)**

> Character animation credits to pixiv Inc.'s VRoid Project

> キャラクターアニメーション: ピクシブ株式会社 VRoidプロジェクト

Place the downloaded `.vrma` files in `/public`:
```
public/
├── VRMA_01.vrma  → show_full_body
├── VRMA_02.vrma  → squat
├── VRMA_03.vrma  → peace_sign
├── VRMA_04.vrma  → shoot
├── VRMA_05.vrma  → spin
├── VRMA_06.vrma  → model_pose
└── VRMA_07.vrma  → greeting
```

### 2. Install and Run

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) and click "Start Talking" to see the avatars chat!

## Project Structure

```
components/animation/
├── Scene.tsx          # Main 3D scene and dialogue system
├── objects/
│   ├── ObjectA.tsx    # Avatar A (left side)
│   └── ObjectB.tsx    # Avatar B (right side)
public/
├── ninja-girl.vrm     # Avatar A model
├── Elizabeth.vrm   # Avatar B model
└── VRMA_*.vrma        # Animation files
```

## How It Works

1. Click "Start Talking" button
2. Avatars take turns speaking with animations
3. Speech bubbles show dialogue text
4. Listening avatar nods along
5. Automatic timing with fade transitions

## Customization

Edit `components/animation/Scene.tsx`:
- Change `DIALOGUE` array to modify conversation
- Adjust `SCENE` config for camera/lighting
- Modify `CONFIG` in ObjectA/ObjectB for avatar positioning

---

Built with ❤️ using VRM avatars and Three.js
