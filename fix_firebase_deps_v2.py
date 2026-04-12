import os
import re

# The script to inject
DB_SCRIPT = '<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>'
AUTH_JS_SCRIPT = '<script src="/auth.js"></script>'

def patch_file(filepath):
    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

    # 1. Add database script after auth-compat script
    if 'firebase-database-compat.js' not in content:
        if 'firebase-auth-compat.js' in content:
            print(f"Adding DB SDK to {filepath}")
            content = re.sub(
                r'(<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>)',
                r'\1\n    ' + DB_SCRIPT,
                content
            )

    # 2. Add auth.js if it has accountBtn but no auth.js
    if 'id="accountBtn"' in content and 'auth.js' not in content:
        print(f"Adding auth.js to {filepath}")
        # Insert before </body>
        if '</body>' in content:
            content = content.replace('</body>', f'    {AUTH_JS_SCRIPT}\n</body>')
        else:
            content += f'\n{AUTH_JS_SCRIPT}'

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

def main():
    for root, dirs, files in os.walk('.'):
        for file in files:
            if file.endswith('.html'):
                patch_file(os.path.join(root, file))

if __name__ == "__main__":
    main()
