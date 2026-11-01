// Removes the previous production bundle (hashed assets) before a rebuild.
import { rmSync } from 'node:fs'
rmSync(new URL('../assets', import.meta.url), { recursive: true, force: true })
