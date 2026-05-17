import frappe
from frappe import _
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

def add_bilingual_user_field():
    
    message = _("Show English Labels")
    # """إنشاء حقل التفعيل في شاشة المستخدم مع التحقق من وجوده أو تحديثه بالترجمة القياسية"""
    
    fieldname = "show_english_labels"
    custom_field_data = {
        "fieldname": fieldname,
        "label": "Show English Labels",
        "description": "This option will display English names alongside Arabic ones.",
        "fieldtype": "Check",
        "insert_after": "language",
        "default": "0"
    }
    
    # 1. إذا كان الحقل غير موجود، يتم إنشاؤه
    if not frappe.db.exists("Custom Field", {"dt": "User", "fieldname": fieldname}):
        custom_fields = {"User": [custom_field_data]}
        frappe.custom.doctype.custom_field.custom_field.create_custom_fields(custom_fields)
        frappe.db.commit()
        print(f"Bilingual ERP: Custom field '{fieldname}' has been created.")
    else:
        # 2. الحل الجذري: تحديث قاعدة البيانات بالقيم البرمجية المترجمة لإلغاء النص القديم الثابت
        frappe.db.set_value("Custom Field", {"dt": "User", "fieldname": fieldname}, "label", "Show English Labels")
        frappe.db.set_value("Custom Field", {"dt": "User", "fieldname": fieldname}, "description", "This option will display English names alongside Arabic ones.")
        frappe.db.commit()
        
        # إجبار النظام على إعادة تحميل خصائص شاشة المستخدم (Clear Doctype Cache)
        frappe.clear_cache(doctype="User")
        print(f"Bilingual ERP: Custom field '{fieldname}' updated and Doctype cache cleared.")

def update_website_context(context):
    if frappe.session.user != "Guest":
        context.show_english_labels = frappe.db.get_value("User", frappe.session.user, "show_english_labels")

def boot_session(bootinfo):
    if frappe.session.user != "Guest":
        bootinfo.user.show_english_labels = frappe.db.get_value("User", frappe.session.user, "show_english_labels")