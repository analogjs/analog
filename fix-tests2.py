import re
path = 'packages/router/signals/src/signals-router.spec.ts'
with open(path, 'r') as f:
    lines = f.readlines()

# find where fetchSpy.mockRestore() is
idx = -1
for i, line in enumerate(lines):
    if 'fetchSpy.mockRestore()' in line:
        idx = i
        break

if idx != -1:
    # After fetchSpy.mockRestore();, there should be `    }\n  });\n`
    # Let's insert `  });\n` after `    }\n`
    for i in range(idx + 1, len(lines)):
        if lines[i].strip() == '}':
            lines.insert(i + 1, '  });\n\n')
            break

with open(path, 'w') as f:
    f.writelines(lines)
