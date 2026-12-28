from playwright.sync_api import sync_playwright
from pathlib import Path
import os
import tempfile
with tempfile.TemporaryDirectory() as output, sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('dialog',lambda d:d.accept())
 page.goto(os.environ.get('ESTIMATEOS_URL','http://127.0.0.1:5173/work-to-income/'))
 page.get_by_role('button',name='Estimates',exact=True).first.click()
 page.get_by_role('button',name='New estimate').click()
 page.get_by_label('Existing client').select_option('client_north')
 page.get_by_label('Asset / model / VIN / premises').fill('ThinkPad T14')
 page.get_by_label('Description of requested work').fill('Replace SSD')
 page.get_by_role('button',name='Suggest operations').click()
 page.get_by_label('I verified scope and time').check()
 # Remove optional mounting adapter (not required)
 page.get_by_role('button',name='Remove material').last.click()
 page.get_by_label('SKU',exact=True).fill('TEST-1')
 page.get_by_role('button',name='Supplier catalog').click()
 page.locator('input[type=file]').set_input_files({'name':'test.csv','mimeType':'text/csv','buffer':b'supplier,sku,name,unit,price,stock,asOf\nTest Supplier,TEST-1,SSD 1TB,pcs,52.50,10,2026-01-01'})
 page.get_by_text('Imported 1 price rows').wait_for()
 page.get_by_role('button',name='Estimates',exact=True).last.click()
 page.get_by_role('button',name='Test Supplier').click()
 page.get_by_label('Verified fit, quantity, availability & price').check()
 page.screenshot(path=str(Path(output)/'estimate-desktop.png'),full_page=True)
 with page.expect_download() as download:
  page.get_by_role('button',name='PDF',exact=True).click()
 doc=download.value; doc.save_as(Path(output)/'quote-test.pdf')
 assert (Path(output)/'quote-test.pdf').stat().st_size>10000
 page.get_by_role('button',name='Approve & create work').click()
 page.get_by_role('button',name='Work records').click()
 work=page.locator('.work-card').filter(has_text='Replace SSD')
 work.get_by_label('Actual minutes').fill('75')
 work.get_by_label('Work record / invoice comment').fill('Installed and tested hardware')
 work.get_by_role('button',name='Complete').click()
 page.get_by_role('button',name='Estimates',exact=True).first.click()
 page.get_by_role('button',name='ThinkPad T14').click()
 page.get_by_role('button',name='Invoice actual work').click()
 page.get_by_text('INV-0002').wait_for()
 invoice=page.locator('tr').filter(has_text='INV-0002')
 with page.expect_download() as download:
  invoice.get_by_title('PDF').click()
 download.value.save_as(Path(output)/'invoice-test.pdf')
 assert (Path(output)/'invoice-test.pdf').stat().st_size>10000
 page.reload()
 page.get_by_role('button',name='Estimates',exact=True).first.click()
 page.get_by_role('button',name='ThinkPad T14').click()
 page.get_by_role('button',name='INV-0002').wait_for()
 page.set_viewport_size({'width':390,'height':844})
 page.wait_for_timeout(350)
 page.screenshot(path=str(Path(output)/'estimate-mobile.png'),full_page=True)
 assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
 assert not errors,errors
 print('PASS: supplier import → exact SKU → quote PDF → approve → work log → invoice PDF → persisted after reload → mobile overflow check')
 b.close()
