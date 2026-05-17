/*
 * File: smm_bilingual_erp.js
 * Version: 1.1.0 (Optimized)
 */

(function() {
    'use strict';

    // القاموس العكسي لتسريع البحث من O(N) إلى O(1)
    let reverseMessagesMap = null;

    const isBilingualEnabled = () => {
        return window.frappe &&
               frappe.boot &&
               frappe.boot.user &&
               frappe.boot.user.show_english_labels == 1;
    };

    const pageNamesMap = {
        "workspaces": "بيئة العمل (Workspace)",
        "form": "نموذج (Form)",
        "list": "قائمة (List)",
        "tree": "عرض الشجرة (Tree)",
        "report": "تقرير (Report)",
        "query-report": "تقرير استعلامي (Report)"
    };

    // بناء القاموس العكسي لمرة واحدة فقط لرفع الأداء
    const buildReverseMessagesMap = () => {
        if (window.frappe && frappe._messages && !reverseMessagesMap) {
            reverseMessagesMap = {};
            for (let key in frappe._messages) {
                // نربط النص العربي (القيمة) بالمفتاح الإنجليزي
                reverseMessagesMap[frappe._messages[key]] = key;
            }
        }
    };

    const handleRefresh = (pageTitle) => {
        const currentUrl = window.location.href;
        const lastRefreshedUrl = sessionStorage.getItem('last_refreshed_url');

        if (currentUrl !== lastRefreshedUrl) {
            console.log(`%c[Gemi Logic] ريفريش للدخول لأول مرة لـ: ${pageTitle}`, "color: white; background: #e74c3c; padding: 2px 5px;");
            sessionStorage.setItem('last_refreshed_url', currentUrl);
            location.reload(); 
        } else {
            sessionStorage.setItem('last_refreshed_url', '');
            console.log(`%c[Gemi Logic] تم عمل ريفريش مسبقاً لهذه الصفحة: ${pageTitle}`, "color: #2ecc71;");
        }
    };

    const makeBilingual = (text) => {
        if (!text || typeof text !== 'string' || text.includes(' - ') || text.includes('{0}') || text.length < 2) {
            return text;
        }

        buildReverseMessagesMap();
        
        // جلب المفتاح الإنجليزي فوراً بدون Loops
        let englishKey = reverseMessagesMap ? reverseMessagesMap[text] : null;
        let translatedText = text;

        if (!englishKey) {
            let trans = window.__original_translator ? window.__original_translator(text) : (window.__ ? window.__(text) : text);
            if (trans && trans !== text) {
                translatedText = trans;
                englishKey = text;
            }
        }

        if (englishKey && translatedText && englishKey !== translatedText) {
            return `${translatedText} (${englishKey})`;
        }
        return text;
    };

    const processWorkspaceElements = () => {
        const selectors = [
            '.standard-sidebar-item', '.sidebar-item-label', '.awesomebar-item-title',
            '.search-bar input', '.awesomplete', 'search-bar',
            '.widget-title span.ellipsis', '.widget-title .ellipsis',
            '.shortcut-widget-box .widget-title span', 
            '.widget.shortcut-widget-box .widget-head .widget-label .widget-title .ellipsis',
            '.widget-head .widget-title', '.widget-label .widget-title', '.widget-label',
            '.widget-head .widget-title .ellipsis', '.widget-head .widget-subtitle', '.widget-title', 
            '.widget-title .ellipsis', '.widget-subtitle', '.standard-widget-label',
            '.widget.links-widget-box', 
            '.shortcut-item-label', '.link-label', '.link-content .item-label', '.link-text',
            '.ellipsis', '.label-area', '.shortcut-link .label', '.link-content .link-text',
            '.step-text', '.btn', '.btn-default', '.btn-secondary', '.onboarding-step-body',
            '.popover-content', '.tooltip-inner', '.description-text', 
            '.help-box', '.form-control', '.h1', '.h2', '.h3', '.h4', '.h5', '.h6',
            '.page-form .standard-filter-section input', '.number-card-label', '.number-card .title',
            '.page-form .standard-filter-section .frappe-control input',
            '.list-row-col .ellipsis .list-subject level', '.step-text', '.step-skip', 'ce-header',
            '.page-head-content .title-text', '.page-head-content .ellipsis',
            '.form-link-title span', '.dt-cell--header', '.hidden-xs', '.dt-cell__content'
        ].join(', ');

        $(selectors).each(function() {
            let $el = $(this);
            let target = $el;
            
            if ($el.children().length > 0 && $el.text().trim() === "") {
                target = $el.find('span, a').first();
            }

            if (target.attr('data-bilingual-processed') === 'true') return;
            
            let currentTxt = "";
            $el.contents().each(function() {
                if (this.nodeType === 3) { 
                    currentTxt += this.nodeValue;
                }
            });
            
            currentTxt = currentTxt.trim();
            if (!currentTxt || /^\d+$/.test(currentTxt) || currentTxt.length < 2) return;

            let bilingualTxt = makeBilingual(currentTxt); 
            
            if (bilingualTxt !== currentTxt) {
                $el.contents().each(function() {
                    if (this.nodeType === 3 && this.nodeValue.trim() === currentTxt) {
                        this.nodeValue = ` ${bilingualTxt} `; 
                    }
                });
                
                $el.attr('title', bilingualTxt); 
                target.attr('data-bilingual-processed', 'true');
                $el.attr('data-bilingual-processed', 'true');
            }
        });
    };

    const initInternalTranslation = () => {
        if (!window.__original_translator && window.__) {
            window.__original_translator = window.__;

            window.__ = function(str, args, context) {
                if (!str || str.includes('{0}') || (args && args.length > 0)) {
                    return window.__original_translator(str, args, context);
                }

                let translated = window.__original_translator(str, args, context);
                let englishKey = str;

                if (translated === str) {
                    buildReverseMessagesMap();
                    if (reverseMessagesMap && reverseMessagesMap[str]) {
                        englishKey = reverseMessagesMap[str];
                        translated = str; 
                    }
                }

                if (translated && englishKey && translated !== englishKey && !translated.includes(' (')) {
                    return `${translated} (${englishKey})`;
                }

                return translated;
            };
            console.log("%c[Gemi Logic] تم تفعيل المحرك المدمج المحسّن 🚀", "color: #27ae60; font-weight: bold;");
        }
    };
    
    // الدوال الخاصة بالمسارات (Handlers)
    const handleWorkspace = (typeDisplayName, pageTitle) => {
        handleRefresh(pageTitle);
        setTimeout(() => {
            processWorkspaceElements();
        }, 500);
        setTimeout(processWorkspaceElements, 2000);
    };

    const handleForm = (typeDisplayName, pageTitle) => { initInternalTranslation(); };
    const handleList = (typeDisplayName, pageTitle) => { initInternalTranslation(); };
    const handleReport = (typeDisplayName, pageTitle) => { initInternalTranslation(); };
    const handleQueryReport = (typeDisplayName, pageTitle) => { initInternalTranslation(); };
    const handleTree = (typeDisplayName, pageTitle) => { initInternalTranslation(); };
    const handleDefault = (typeDisplayName, pageTitle) => {};

    const logLocation = () => {
        if (!window.frappe || !frappe.get_route) return;
        const route = frappe.get_route();
        
        if (!route || route.length === 0 || route[0] === "") {
            return;
        }

        const systemKey = route[0].toLowerCase();
        const typeDisplayName = pageNamesMap[systemKey] || route[0];
        const pageTitle = route[1] || "الرئيسية";

        if (systemKey === "workspaces")         handleWorkspace(typeDisplayName, pageTitle);
        else if (systemKey === "form")          handleForm(typeDisplayName, pageTitle);
        else if (systemKey === "list")          handleList(typeDisplayName, pageTitle);
        else if (systemKey === "report")        handleReport(typeDisplayName, pageTitle);
        else if (systemKey === "query-report")  handleQueryReport(typeDisplayName, pageTitle);
        else if (systemKey === "tree")          handleTree(typeDisplayName, pageTitle);
        else                                    handleDefault(typeDisplayName, pageTitle); 
    };

    let globalObserver = null;
    const startGlobalObserver = () => {
        if (globalObserver) return; // منع التكرار

        const targetNode = document.body;
        const config = { childList: true, subtree: true };

        const callback = () => {
            clearTimeout(window.gemiObserverTimeout);
            window.gemiObserverTimeout = setTimeout(() => {
                processWorkspaceElements();
            }, 300);
        };

        globalObserver = new MutationObserver(callback);
        globalObserver.observe(targetNode, config);
    };

    const startGemi = () => {
        if (isBilingualEnabled()) {
            buildReverseMessagesMap(); // بناء الخريطة فوراً عند التشغيل
            logLocation();
            startGlobalObserver();
            
            frappe.router.on('change', () => {
                setTimeout(logLocation, 100);
            });
        }
    };

    $(document).ready(() => {
        if (window.frappe) {
            frappe.after_ajax(() => {
                startGemi();
            });
        }
    });

})();