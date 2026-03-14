import re
import os

with open("c:/websites/Tejasvin/product.html", "r", encoding="utf-8") as f:
    template = f.read()

products = [
    {"id": "abhimanyu", "name": "ABHIMANYU Oversized Tee", "img_text": "ABHIMANYU"},
    {"id": "bheeman", "name": "BHEEMAN OVERSIZED TEE", "img_text": "BHEEMAN"},
    {"id": "bhishma", "name": "BHISHMA Oversized Tee", "img_text": "BHISHMA"},
    {"id": "calm-power", "name": "Calm Power Oversized Tee", "img_text": "CALM+POWER"},
    {"id": "krishna", "name": "KRISHNA - Divine Oversized Tee", "img_text": "KRISHNA"}
]

for p in products:
    content = template
    # Replace the visible title
    content = content.replace(">ABHIMANYU Oversized Tee<", f'>{p["name"]}<')
    content = content.replace("ABHIMANYU Oversized Tee - TEJASVIN", f'{p["name"]} - TEJASVIN')
    
    # Replace the breadcrumb active page
    content = content.replace('aria-current="page">ABHIMANYU Oversized Tee</li>', f'aria-current="page">{p["name"]}</li>')
    
    # Replace placeholder image text overlay
    content = content.replace("text=ABHIMANYU", f"text={p['img_text']}")
    
    # Replace image alt text
    content = content.replace('alt="ABHIMANYU Oversized Tee Front"', f'alt="{p["name"]} Front"')
    
    # Replace hidden input value
    content = content.replace('id="productName" value="ABHIMANYU Oversized Tee"', f'id="productName" value="{p["name"]}"')
    
    with open(f"c:/websites/Tejasvin/product-{p['id']}.html", "w", encoding="utf-8") as f:
        f.write(content)
        
print("Product pages generated successfully.")
