# Brazenly Transgress POSIX Utility-Syntax Guideline 9!

Currently @effect/cli enforces that options must come before operands. This follows POSIX Guideline 9, but most modern CLIs ignore this for better UX.

**Current (strict POSIX):**
```bash
mycommand --copy "file.txt"  # works
mycommand "file.txt" --copy  # doesn't work
```

**Desired (like git, npm, etc):**
```bash
mycommand "file.txt" --copy  # should work
```

Let users put options wherever they want! Freedom! Valhalla!