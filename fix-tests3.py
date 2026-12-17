import re
path = 'packages/router/signals/src/signals-router.spec.ts'
with open(path, 'r') as f:
    lines = f.readlines()

# delete the '  });\n' at 975 (or any between 972 and 977)
# actually just let's filter out any line that is just `  });\n` or `});\n` between the last test and my new tests.
# Even simpler: I'll rewrite the end.

idx_end_of_fetch = -1
for i, line in enumerate(lines):
    if 'fetchSpy.mockRestore()' in line:
        idx_end_of_fetch = i
        break

# The structure should be:
# 970:      fetchSpy.mockRestore();
# 971:    }
# 972:  });

# Then my tests
# Then `});\n` at the end

if idx_end_of_fetch != -1:
    idx_start_of_my_tests = -1
    for i in range(idx_end_of_fetch, len(lines)):
        if "it('lets error boundaries catch child errors" in lines[i]:
            idx_start_of_my_tests = i
            break
            
    if idx_start_of_my_tests != -1:
        # keep lines up to idx_end_of_fetch + 2 (which is `  });\n`)
        new_lines = lines[:idx_end_of_fetch + 3]
        
        # then append my tests
        new_lines.extend(lines[idx_start_of_my_tests:-2]) # up to the last 2 lines
        
        # then append the closing `});\n`
        new_lines.append('});\n')
        
        with open(path, 'w') as f:
            f.writelines(new_lines)
