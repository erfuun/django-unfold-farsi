(function () {
  "use strict";

  const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const PERSIAN_MONTHS = [
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند",
  ];

  function toPersianDigits(val) {
    return String(val).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }

  function toAsciiDigits(val) {
    return String(val)
      .replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
      .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  }

  // Exact Jalali -> Gregorian conversion (matches jdatetime behavior)
  function jalaliToGregorian(jy, jm, jd) {
    let gy;
    if (jy > 979) {
      gy = 1600;
      jy -= 979;
    } else {
      gy = 621;
    }
    let days =
      365 * jy +
      Math.floor(jy / 33) * 8 +
      Math.floor(((jy % 33) + 3) / 4) +
      78 +
      jd +
      (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
    gy += 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
      gy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }
    let gd = days + 1;
    const salA = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm;
    for (gm = 1; gm <= 12; gm++) {
      const v = salA[gm];
      if (gd <= v) break;
      gd -= v;
    }
    return [gy, gm, gd];
  }

  /* ── 1. Theme Toggle ─────────────────────────────────────────── */
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem("unfold-farsi-theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    htmlEl.setAttribute("data-theme", savedTheme);
  }

  themeToggle.addEventListener("click", () => {
    const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    htmlEl.setAttribute("data-theme", next);
    localStorage.setItem("unfold-farsi-theme", next);
  });

  /* ── 2. Segmented Thumb Positioning ──────────────────────────── */
  function syncSegmentedThumb(container) {
    if (!container) return;
    const thumb = container.querySelector(".segmented-thumb");
    const active = container.querySelector(".seg-btn.is-active");
    if (!thumb || !active) return;
    const left = active.offsetLeft;
    const width = active.offsetWidth;
    thumb.style.width = `${width}px`;
    thumb.style.transform = `translateX(${left - 3}px)`;
  }

  const allSegmented = Array.from(document.querySelectorAll(".segmented"));
  function syncAllThumbs() {
    allSegmented.forEach(syncSegmentedThumb);
  }
  window.addEventListener("resize", syncAllThumbs);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncAllThumbs);
  }
  requestAnimationFrame(syncAllThumbs);

  /* ── 3. Copy Helper ──────────────────────────────────────────── */
  function flashCopied(btn, resetLabel) {
    btn.classList.add("is-copied");
    const label = btn.querySelector(".copy-label");
    if (label) label.textContent = "Copied";
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.classList.remove("is-copied");
      if (label) label.textContent = resetLabel;
    }, 1600);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  }

  /* ── 4. Install Command Switcher ─────────────────────────────── */
  const INSTALL_CMDS = {
    uv: "uv add django-unfold-farsi",
    pip: "pip install django-unfold-farsi",
  };
  const installCmdEl = document.getElementById("install-cmd");
  const copyInstallBtn = document.getElementById("copy-install-btn");

  document.querySelectorAll(".pkg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pkg-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      installCmdEl.textContent = INSTALL_CMDS[btn.dataset.pkg] || INSTALL_CMDS.uv;
    });
  });

  copyInstallBtn.addEventListener("click", async () => {
    await copyText(installCmdEl.textContent.trim());
    flashCopied(copyInstallBtn, "Copy");
  });

  /* ── 5. Interactive Django Unfold Admin Preview ──────────────── */
  const I18N = {
    fa: {
      siteTitle: "پنل مدیریت",
      siteHeader: "فروشگاه نمونه",
      navSection: "مدیریت سفارش‌ها",
      navOrders: "سفارش‌ها",
      navCustomers: "مشتریان",
      navSettings: "تنظیمات",
      crumbHome: "خانه",
      crumbApp: "فروشگاه",
      crumbCurrent: "سفارش‌ها",
      pageTitle: "انتخاب سفارش برای تغییر",
      colId: "شناسه",
      colCustomer: "مشتری",
      colDate: "تاریخ ثبت",
      colStatus: "وضعیت",
      filterTitle: "بر اساس تاریخ ثبت",
      fAll: "همه",
      fToday: "امروز",
      fWeek: "۷ روز گذشته",
      fMonth: "این ماه (جلالی)",
      fYear: "امسال (جلالی)",
      dateChip: "چهارشنبه، ۱۱ آذر ۱۴۰۵",
      dirBadge: 'dir="rtl" · Vazirmatn',
      paid: "پرداخت‌شده",
      pending: "در انتظار",
    },
    en: {
      siteTitle: "Admin Panel",
      siteHeader: "Sample Store",
      navSection: "Order Management",
      navOrders: "Orders",
      navCustomers: "Customers",
      navSettings: "Settings",
      crumbHome: "Home",
      crumbApp: "Store",
      crumbCurrent: "Orders",
      pageTitle: "Select order to change",
      colId: "ID",
      colCustomer: "Customer",
      colDate: "Created at",
      colStatus: "Status",
      filterTitle: "By created at",
      fAll: "All",
      fToday: "Today",
      fWeek: "Past 7 days",
      fMonth: "This month",
      fYear: "This year",
      dateChip: "Wed, Dec 2, 2026",
      dirBadge: 'dir="ltr" · Inter',
      paid: "Paid",
      pending: "Pending",
    },
  };

  const DATASETS = {
    normal: [
      {
        id: "ORD-1042",
        nameFa: "سارا محمدی",
        nameEn: "Sara Mohammadi",
        email: "sara.m@example.com",
        dateFa: "۱۴۰۵/۰۹/۱۱",
        dateEn: "2026-12-02",
        periods: ["all", "today", "week", "month", "year"],
        status: "paid",
      },
      {
        id: "ORD-1041",
        nameFa: "امیرحسین رضایی",
        nameEn: "Amirhossein Rezaei",
        email: "amir.rezaei@example.ir",
        dateFa: "۱۴۰۵/۰۹/۰۸",
        dateEn: "2026-11-29",
        periods: ["all", "week", "month", "year"],
        status: "paid",
      },
      {
        id: "ORD-1039",
        nameFa: "نیلوفر کریمی",
        nameEn: "Niloofar Karimi",
        email: "niloofar@studio.ir",
        dateFa: "۱۴۰۵/۰۹/۰۲",
        dateEn: "2026-11-23",
        periods: ["all", "month", "year"],
        status: "pending",
      },
      {
        id: "ORD-1018",
        nameFa: "کیانوش فرهادی",
        nameEn: "Kianoosh Farhadi",
        email: "kianoosh@acme.dev",
        dateFa: "۱۴۰۵/۰۶/۱۵",
        dateEn: "2026-09-06",
        periods: ["all", "year"],
        status: "paid",
      },
    ],
    worst: [
      {
        id: "ORD-1284",
        nameFa: "الکساندرا ویشنفسکا-کووالچیک",
        nameEn: "Aleksandra Wiśniewska-Kowalczyk",
        email: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
        dateFa: "۱۴۰۵/۰۹/۱۱",
        dateEn: "2026-12-02",
        periods: ["all", "today", "week", "month", "year"],
        status: "paid",
      },
      {
        id: "ORD-1283",
        nameFa: "جو",
        nameEn: "Jo",
        email: "jo@x.co",
        dateFa: "۱۴۰۵/۰۹/۰۹",
        dateEn: "2026-11-30",
        periods: ["all", "week", "month", "year"],
        status: "pending",
      },
      {
        id: "ORD-1282",
        nameFa: "محمدعلی طباطبایی‌نژاد (شعبه مرکزی تهران)",
        nameEn: "Mohammadali Tabatabaeinezhad (Central Branch)",
        email: "ops+tehran-fulfillment@enterprise-logistics.co.ir",
        dateFa: "۱۴۰۵/۰۸/۲۷",
        dateEn: "2026-11-18",
        periods: ["all", "year"],
        status: "paid",
      },
    ],
  };

  let previewLang = "fa";
  let previewDataset = "normal";
  let previewPeriod = "all";

  const unfoldStage = document.getElementById("unfold-stage");
  const previewTbody = document.getElementById("preview-tbody");
  const rowsSummary = document.getElementById("rows-summary");
  const sidebarCount = document.getElementById("sidebar-count");
  const previewDateChip = document.getElementById("preview-date-chip");
  const activeDirBadge = document.getElementById("active-dir-badge");
  const enPlural = new Intl.PluralRules("en");

  function renderPreview() {
    const dict = I18N[previewLang];
    unfoldStage.setAttribute("dir", previewLang === "fa" ? "rtl" : "ltr");
    unfoldStage.setAttribute("data-lang", previewLang);

    unfoldStage.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });

    previewDateChip.textContent = dict.dateChip;
    activeDirBadge.textContent = dict.dirBadge;

    const allRows = DATASETS[previewDataset];
    const filtered = allRows.filter((row) => row.periods.includes(previewPeriod));

    const totalBadge = previewDataset === "worst" ? 1284 : allRows.length;
    sidebarCount.textContent = previewLang === "fa" ? toPersianDigits(totalBadge.toLocaleString("en-US")) : totalBadge.toLocaleString("en-US");

    if (previewLang === "fa") {
      rowsSummary.textContent = `${toPersianDigits(filtered.length)} سفارش`;
    } else {
      const word = enPlural.select(filtered.length) === "one" ? "order" : "orders";
      rowsSummary.textContent = `${filtered.length} ${word}`;
    }

    previewTbody.innerHTML = "";
    if (filtered.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.style.textAlign = "center";
      td.style.color = "var(--ink-muted)";
      td.style.padding = "24px 12px";
      td.textContent = previewLang === "fa" ? "سفارشی در این بازه ثبت نشده است." : "No orders in this period.";
      tr.appendChild(td);
      previewTbody.appendChild(tr);
      return;
    }

    filtered.forEach((row) => {
      const tr = document.createElement("tr");

      const tdId = document.createElement("td");
      tdId.className = "cell-id";
      tdId.textContent = row.id;

      const tdCustomer = document.createElement("td");
      tdCustomer.className = "cell-customer";
      const nameSpan = document.createElement("span");
      nameSpan.className = "customer-name";
      nameSpan.textContent = previewLang === "fa" ? row.nameFa : row.nameEn;
      const emailSpan = document.createElement("span");
      emailSpan.className = "customer-email";
      emailSpan.textContent = row.email;
      tdCustomer.append(nameSpan, emailSpan);

      const tdDate = document.createElement("td");
      tdDate.className = "cell-date";
      tdDate.textContent = previewLang === "fa" ? row.dateFa : row.dateEn;

      const tdStatus = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = `status-pill ${row.status === "paid" ? "status-paid" : "status-pending"}`;
      pill.textContent = dict[row.status];
      tdStatus.appendChild(pill);

      tr.append(tdId, tdCustomer, tdDate, tdStatus);
      previewTbody.appendChild(tr);
    });
  }

  document.querySelectorAll("#lang-segmented .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#lang-segmented .seg-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      previewLang = btn.dataset.lang;
      syncSegmentedThumb(document.getElementById("lang-segmented"));
      renderPreview();
    });
  });

  document.querySelectorAll("#data-segmented .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#data-segmented .seg-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      previewDataset = btn.dataset.dataset;
      syncSegmentedThumb(document.getElementById("data-segmented"));
      renderPreview();
    });
  });

  document.querySelectorAll("#filter-list .filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#filter-list .filter-chip").forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      previewPeriod = chip.dataset.period;
      renderPreview();
    });
  });

  document.querySelectorAll(".unfold-nav-item").forEach((item) => {
    item.addEventListener("click", () => {
      document.querySelectorAll(".unfold-nav-item").forEach((i) => i.classList.remove("is-active"));
      item.classList.add("is-active");
    });
  });

  renderPreview();

  /* ── 6. Live Jalali Picker Inspector ─────────────────────────── */
  const dateInput = document.getElementById("demo-jalali-date");
  const timeInput = document.getElementById("demo-jalali-time");
  const inspectorOut = document.getElementById("picker-inspector-output");

  function updatePickerInspector() {
    const rawDate = toAsciiDigits(dateInput.value.trim());
    const rawTime = toAsciiDigits(timeInput.value.trim());

    const dateMatch = rawDate.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    const timeMatch = rawTime.match(/^(\d{1,2}):(\d{1,2})$/);

    let datePython = "None  # enter YYYY/MM/DD";
    let formattedDate = "—";
    let longDate = "";

    if (dateMatch) {
      const jy = Number(dateMatch[1]);
      const jm = Number(dateMatch[2]);
      const jd = Number(dateMatch[3]);
      if (jm >= 1 && jm <= 12 && jd >= 1 && jd <= 31 && jy >= 1300 && jy <= 1500) {
        const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
        datePython = `datetime.date(${gy}, ${gm}, ${gd})`;
        const pad = (n) => String(n).padStart(2, "0");
        formattedDate = toPersianDigits(`${jy}/${pad(jm)}/${pad(jd)}`);
        longDate = `${toPersianDigits(jd)} ${PERSIAN_MONTHS[jm - 1]} ${toPersianDigits(jy)}`;
      }
    }

    let timePython = "None  # enter HH:MM";
    let formattedTime = "";
    if (timeMatch) {
      const hh = Number(timeMatch[1]);
      const mm = Number(timeMatch[2]);
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        timePython = `datetime.time(${hh}, ${mm})`;
        formattedTime = toPersianDigits(`${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`);
      }
    }

    const combined = formattedTime ? `${formattedDate} ${formattedTime}` : formattedDate;
    const comment = longDate ? `  # ${longDate}` : "";

    inspectorOut.textContent = `# Cleaned values (JalaliDateField / JalaliTimeField)
cleaned_data = {
    "delivery_date": ${datePython},
    "delivery_time": ${timePython},
}

# Formatted with unfold_farsi.format_jalali()
"${combined}"${comment}`;
  }

  ["input", "change"].forEach((evt) => {
    dateInput.addEventListener(evt, updatePickerInspector);
    timeInput.addEventListener(evt, updatePickerInspector);
  });
  updatePickerInspector();

  /* ── 7. Template Tags Explorer ───────────────────────────────── */
  const TAG_EXAMPLES = {
    "jdate-default": {
      template: "{% load jalali_tags %}\n\n{{ order.created_at|jdate }}",
      output: "۱۴۰۵/۰۹/۱۱",
      dir: "rtl",
      python: 'format_jalali(order.created_at, "Y/m/d")',
    },
    "jdate-long": {
      template: '{% load jalali_tags %}\n\n{{ order.created_at|jdate:"j F Y" }}',
      output: "۱۱ آذر ۱۴۰۵",
      dir: "rtl",
      python: 'format_jalali(order.created_at, "j F Y")',
    },
    "jdate-latin": {
      template: '{% load jalali_tags %}\n\n{{ order.created_at|jdate:"Y/m/d:latin" }}',
      output: "1405/09/11",
      dir: "ltr",
      python: 'format_jalali(order.created_at, "Y/m/d", latin=True)',
    },
    jdatetime: {
      template: '{% load jalali_tags %}\n\n{{ order.created_at|jdatetime:"j F · H:i" }}',
      output: "۱۱ آذر · ۱۳:۳۰",
      dir: "rtl",
      python: 'format_jalali(order.created_at, "j F · H:i")',
    },
    jrelative: {
      template: "{% load jalali_tags %}\n\n{{ order.created_at|jrelative }}",
      output: "۵ دقیقه پیش",
      dir: "rtl",
      python: "jalali_relative_time(order.created_at)",
    },
    digits: {
      template: '{% load jalali_tags %}\n\n{{ "Order #1042"|persian_digits }}',
      output: "Order #۱۰۴۲",
      dir: "ltr",
      python: 'to_persian_digits("Order #1042")',
    },
  };

  const tagTemplateCode = document.getElementById("tag-template-code");
  const tagRenderValue = document.getElementById("tag-render-value");
  const tagPythonEquiv = document.getElementById("tag-python-equiv");
  let swapTimer = null;

  document.querySelectorAll(".tag-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tag-tab").forEach((t) => {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");

      const item = TAG_EXAMPLES[tab.dataset.tag];
      tagTemplateCode.textContent = item.template;
      tagPythonEquiv.innerHTML = `<code>${item.python}</code>`;

      tagRenderValue.classList.add("is-swapping");
      clearTimeout(swapTimer);
      swapTimer = setTimeout(() => {
        tagRenderValue.setAttribute("dir", item.dir);
        tagRenderValue.textContent = item.output;
        tagRenderValue.classList.remove("is-swapping");
      }, 95);
    });
  });

  document.querySelectorAll(".mini-copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      await copyText(target.textContent);
      const prev = btn.textContent;
      btn.textContent = "Copied";
      clearTimeout(btn._miniTimer);
      btn._miniTimer = setTimeout(() => {
        btn.textContent = prev;
      }, 1400);
    });
  });

  /* ── 8. Quick Start Code Tabs ────────────────────────────────── */
  const CODE_SNIPPETS = {
    settings: `# settings.py
from django.templatetags.static import static
from unfold_farsi.settings import apply_unfold_farsi_defaults

INSTALLED_APPS = [
    "unfold_farsi",   # must precede unfold
    "unfold",
    "django.contrib.admin",
    # ...
]

MIDDLEWARE = [
    "django.contrib.sessions.middleware.SessionMiddleware",
    "unfold_farsi.middleware.PersianDefaultLanguageMiddleware",  # before LocaleMiddleware
    "django.middleware.locale.LocaleMiddleware",
    # ...
]

LANGUAGE_CODE = "fa"
LANGUAGES = [("fa", "فارسی"), ("en", "English")]
USE_I18N = True

UNFOLD = apply_unfold_farsi_defaults(
    {
        "SITE_TITLE": "پنل مدیریت",
        "SITE_HEADER": "سایت من",
    },
    static=static,
)`,
    admin: `# admin.py
from django.contrib import admin
from unfold_farsi.admin import (
    JalaliDateListFilter,
    ModelAdmin,
    TabularInline,
)
from .models import Order, OrderItem


class OrderItemInline(TabularInline):
    model = OrderItem


@admin.register(Order)
class OrderAdmin(ModelAdmin):
    list_display = ["id", "customer", "created_at", "delivery_date"]
    list_filter = [("created_at", JalaliDateListFilter)]
    inlines = [OrderItemInline]`,
    urls: `# urls.py
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("i18n/", include("django.conf.urls.i18n")),  # enables language switcher
    path("admin/", admin.site.urls),
]`,
    widgets: `# forms.py
from django import forms
from unfold_farsi.widgets import (
    JalaliDateField,
    JalaliDateTimeField,
    JalaliDateWidget,
    JalaliSplitDateTimeWidget,
    JalaliTimeField,
    JalaliTimeWidget,
)


class EventForm(forms.Form):
    start_date = JalaliDateField(widget=JalaliDateWidget)
    start_time = JalaliTimeField(widget=JalaliTimeWidget)
    created_at = JalaliDateTimeField(widget=JalaliSplitDateTimeWidget)`,
  };

  const quickstartCodeEl = document.getElementById("quickstart-code");
  const copyCodeBtn = document.getElementById("copy-code-btn");
  quickstartCodeEl.textContent = CODE_SNIPPETS.settings;

  document.querySelectorAll("#code-segmented .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#code-segmented .seg-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      quickstartCodeEl.textContent = CODE_SNIPPETS[btn.dataset.file];
      syncSegmentedThumb(document.getElementById("code-segmented"));
    });
  });

  copyCodeBtn.addEventListener("click", async () => {
    await copyText(quickstartCodeEl.textContent);
    flashCopied(copyCodeBtn, "Copy");
  });

  /* ── 9. System Checks Simulator ──────────────────────────────── */
  const chkW001 = document.getElementById("chk-w001");
  const chkW002 = document.getElementById("chk-w002");
  const chkW003 = document.getElementById("chk-w003");
  const terminalStatus = document.getElementById("terminal-status");
  const terminalOutput = document.getElementById("terminal-output");

  function renderChecks() {
    const warnings = [];
    if (!chkW001.checked) {
      warnings.push(
        "?: (unfold_farsi.W001) 'unfold_farsi' should come before 'unfold' in INSTALLED_APPS so its template and static overrides take precedence."
      );
    }
    if (!chkW002.checked) {
      warnings.push(
        "?: (unfold_farsi.W002) unfold_farsi middleware is not installed. Add 'unfold_farsi.middleware.PersianDefaultLanguageMiddleware' before 'django.middleware.locale.LocaleMiddleware' in MIDDLEWARE."
      );
    } else if (!chkW003.checked) {
      warnings.push(
        "?: (unfold_farsi.W003) 'unfold_farsi.middleware.PersianDefaultLanguageMiddleware' should run before 'django.middleware.locale.LocaleMiddleware'."
      );
    }

    chkW003.disabled = !chkW002.checked;

    if (warnings.length === 0) {
      terminalStatus.textContent = "0 warnings";
      terminalStatus.className = "terminal-status is-ok";
      terminalOutput.textContent = "System check identified no issues (0 silenced).";
    } else {
      const label = warnings.length === 1 ? "1 warning" : `${warnings.length} warnings`;
      terminalStatus.textContent = label;
      terminalStatus.className = "terminal-status is-warn";
      terminalOutput.textContent =
        "SystemCheckError: System check identified some issues:\n\nWARNINGS:\n" +
        warnings.join("\n\n") +
        `\n\nSystem check identified ${warnings.length} ${warnings.length === 1 ? "issue" : "issues"} (0 silenced).`;
    }
  }

  [chkW001, chkW002, chkW003].forEach((el) => el.addEventListener("change", renderChecks));
  renderChecks();
})();
