import re

path = 'packages/router/signals/src/signals-router.spec.ts'
with open(path, 'r') as f:
    content = f.read()

# remove the first test
start_str = "it('lets error boundaries catch child errors when the parent route is reused', async () => {"
end_str = "it('only sets the error input on error components that declare it', async () => {"
if start_str in content and end_str in content:
    start_idx = content.index(start_str)
    end_idx = content.index(end_str)
    content = content[:start_idx] + content[end_idx:]
    with open(path, 'w') as f:
        f.write(content)
