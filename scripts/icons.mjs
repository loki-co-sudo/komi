import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
const source = await readFile(new URL('../public/icon.svg', import.meta.url))
for (const size of [180, 192, 512])
  await sharp(source)
    .resize(size, size)
    .png()
    .toFile(new URL(`../public/icon-${size}.png`, import.meta.url).pathname)
await sharp({
  create: { width: 512, height: 512, channels: 4, background: '#3d5740' },
})
  .composite([
    {
      input: await sharp(source).resize(360, 360).toBuffer(),
      gravity: 'centre',
    },
  ])
  .png()
  .toFile(new URL('../public/icon-maskable.png', import.meta.url).pathname)
