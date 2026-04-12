import os

# The fragment to search for and the fragment to insert
SEARCH_STR = 'firebase-auth-compat.js"></script>'
INSERT_STR = '\n  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>'

def patch_all():
    count = 0
    for root, dirs, files in os.walk('.'):
        for file in files:
            if file.endswith('.html'):
                filepath = os.path.join(root, file)
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                
                if SEARCH_STR in content and 'firebase-database-compat.js' not in content:
                    new_content = content.replace(SEARCH_STR, SEARCH_STR + INSERT_STR)
                    with open(filepath, 'w', encoding='utf-8') as f:
                        f.write(new_content)
                    print(f"Patched: {filepath}")
                    count += 1
    print(f"Total patched: {count}")

if __name__ == "__main__":
    patch_all()
