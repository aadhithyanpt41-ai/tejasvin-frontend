import os

# HTML block to insert for Total Visits
TOTAL_VISITS_HTML = """
      <div class="stat-card">
        <div class="stat-icon"><i class="fas fa-history"></i></div>
        <div class="stat-details">
          <p>Total Visits (All-time)</p>
          <h3 id="statTotalVisits">0</h3>
        </div>
      </div>"""

def patch_admin_html():
    filepath = 'admin/index.html'
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return

    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Search for the Live Visitors card ending
    search_pattern = 'id="statLiveVisitors">0</h3>\n      </div>\n    </div>'
    
    # Try a more flexible search if the above fails
    if 'id="statLiveVisitors"' in content and 'statTotalVisits' not in content:
        # We'll just insert it after the parent div of statLiveVisitors
        # Looking for the next </div> </div> after statLiveVisitors
        placeholder = 'id="statLiveVisitors">0</h3>'
        idx = content.find(placeholder)
        if idx != -1:
            # Find the closing tag of the stat-card
            end_idx = content.find('</div>', content.find('</div>', idx) + 1) + 6
            new_content = content[:end_idx] + TOTAL_VISITS_HTML + content[end_idx:]
            
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(new_content)
            print("Successfully patched admin/index.html")
        else:
            print("Could not find statLiveVisitors in HTML")
    else:
        print("File already patched or placeholder not found.")

if __name__ == "__main__":
    patch_admin_html()
