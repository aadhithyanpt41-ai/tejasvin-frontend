import os
import re

root_dir = r"c:\websites\Tejasvin\products"

for root, dirs, files in os.walk(root_dir):
    for file in files:
        if file.endswith("index.html"):
            path = os.path.join(root, file)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
            
            # fix addToCart href if it exists
            content = content.replace("window.location.href='checkout.html'", "window.location.href='/checkout/'")
            content = content.replace('window.location.href="checkout.html"', 'window.location.href="/checkout/"')
            
            # fix buyNowBtn logic to add to cart and redirect to checkout
            # The structure is document.getElementById('buyNowBtn').addEventListener('click', ...);
            # We want to replace it entirely. Let's find exactly what to replace.
            
            # regex to find document.getElementById('buyNowBtn').addEventListener('click', ...);
            # up to the semicolon or closing tag 
            pattern = re.compile(r"document\.getElementById\('buyNowBtn'\)\.addEventListener\('click',\s*(function\s*\(\)\s*\{.*?\}\);*(\s*\})?\))(\s*;)?", re.DOTALL)
            
            replacement = "document.getElementById('buyNowBtn').addEventListener('click', function() { if(!requireSize()) return; Cart.add({...PRODUCT,size:selectedSize}); window.location.href='/checkout/'; });"
            
            content = pattern.sub(replacement, content)
            
            with open(path, "w", encoding="utf-8") as f:
                f.write(content)
                
print("Updated product JS.")
