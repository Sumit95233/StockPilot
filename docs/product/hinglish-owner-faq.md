# StockPilot — Owner Guide (Simple Hinglish FAQ)

### 1. CM1, CM2, CM3 mein kya farq hai?
- **CM1 (Product Margin):** Net sales mein se sirf product cost (`COGS`) ghataane ke baad jo bachta hai.
- **CM2 (After Channel & Shipping):** CM1 mein se packaging, forward/reverse shipping, aur marketplace commission/closing/payment fees ghataane ke baad.
- **CM3 (True Contribution):** CM2 mein se advertising / marketing spend ghataane ke baad. **Agar CM3 negative hai, to zyada sales se bhi loss badh raha hai!**

### 2. RTO/COD Impact alag se kyun dikhta hai?
COD order wapas aane par sirf sales lost nahi hoti — forward shipping, reverse shipping, non-recoverable marketplace fee, aur damaged stock ka cost seedha profit kha jaata hai.

### 3. TCS / TDS ko expense mein kyun nahi ginte?
TCS/TDS cash-flow withholding hai jo tax credit ke roop mein claim ho sakta hai — isliye StockPilot isse **Reconciliation** mein alag dikhata hai, CM2 expense mein double-count nahi karta.

### 4. Agar same CSV galti se do baar upload ho jaaye to?
StockPilot har file ka **SHA-256 checksum** aur har row ki **natural idempotency key** check karta hai — double-counting kabhi nahi hoti.

### 5. Unmatched SKU warning ka matlab kya hai?
Order mein koi aisa SKU aaya jiska `unit_cogs` aapne `sku_costs` sheet mein upload nahi kiya. Row drop nahi hoti — bas incomplete margin warning dikhti hai jab tak cost add na ho.
