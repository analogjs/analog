import re

path = 'packages/router/signals/src/signals-router.spec.ts'
with open(path, 'r') as f:
    content = f.read()

# I need to insert `  });\n` before the tests.
# Let's find the start of the tests I added:
content = content.replace("  it('lets error boundaries catch child errors", "  });\n\n  it('lets error boundaries catch child errors")
# But wait, my script replaced `  });\n});\n` with the new tests + `  });\n});\n`.
# That means the last test is missing its closing `  });\n`.

with open(path, 'w') as f:
    f.write(content)
