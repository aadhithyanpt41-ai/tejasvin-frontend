import os
import re

# Precise Firebase/Auth scripts to ensure are present
FIREBASE_SCRIPTS = [
    '<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>',
    '<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>',
    '<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>'
]
AUTH_SCRIPT = '<script src="/auth.js"></script>'

def patch_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # If the file has a header account button, it MUST have auth.js and Firebase
    has_account_btn = 'id="accountBtn"' in content
    
    if not has_account_btn:
        return # Skip files without account button (unlikely to need auth presence)

    # Check for existing scripts
    has_firebase_db = 'firebase-database-compat.js' in content
    has_auth_js = 'auth.js' in content
    
    if has_firebase_db and has_auth_js:
        return # Already patched

    print(f"Patching {filepath}...")
    
    # Logic: Find the last script or the end of </body> and insert there
    # But usually we insert before </body>
    
    # 1. Ensure all Firebase scripts are present
    if 'firebase-app-compat.js' not in content:
        # If no firebase at all, insert the whole block
        new_scripts = "\n".join(FIREBASE_SCRIPTS + [AUTH_SCRIPT])
    else:
        # Patch existing firebase block
        # Find where firebase-auth-compat.js is and insert database-compat after it
        content = content.replace(
            'firebase-auth-compat.js"></script>',
            'firebase-auth-compat.js"></script>\n    <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>'
        )
        new_scripts = ""
        if 'auth.js' not in content:
            new_scripts = AUTH_SCRIPT

    if new_scripts:
        if '</body>' in content:
            content = content.replace('</body>', f'    {new_scripts}\n</body>')
        else:
            content += f'\n{new_scripts}'

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

def main():
    for root, dirs, files in os.walk('.'):
        for file in files:
            if file.endswith('.html'):
                patch_file(os.path.join(root, file))

if __name__ == "__main__":
    main()
