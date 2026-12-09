# Run from the repository root with Node.js 24, Git, and VHS installed.
Output docs/media/workbench-vhs.gif
Set Shell "bash"
Set FontSize 19
Set Width 1200
Set Height 720
Set Theme "Catppuccin Frappe"
Set Padding 28
Set WindowBar Colorful
Set CursorBlink false
Set Framerate 15
Set TypingSpeed 50ms

Type "node scripts/workbench.mjs audit . | head -n 8"
Enter
Sleep 3s
Type 'node scripts/workbench.mjs tool semver-bump --input "1.1.0 minor"'
Enter
Sleep 3s
Type 'node scripts/workbench.mjs tools | wc -l'
Enter
Sleep 3s
