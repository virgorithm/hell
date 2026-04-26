from html import escape
import re
import textwrap

from django.core.files.base import ContentFile

from core.report_definitions import get_quarterly_report_definition


class ReportFileService:
    @staticmethod
    def attach_generated_report_file(report):
        definition = get_quarterly_report_definition(report.report_type)
        if not definition:
            return

        html_content = ReportFileService._render_quarterly_report_html(report, definition)
        html_filename = ReportFileService._build_filename(report, definition['label'], 'html')
        pdf_content = ReportFileService._render_quarterly_report_pdf(report, definition)
        pdf_filename = ReportFileService._build_filename(report, definition['label'], 'pdf')

        if report.attachment:
            report.attachment.delete(save=False)
        if report.pdf_attachment:
            report.pdf_attachment.delete(save=False)

        report.attachment.save(
            html_filename,
            ContentFile(html_content.encode('utf-8')),
            save=False,
        )
        report.pdf_attachment.save(
            pdf_filename,
            ContentFile(pdf_content),
            save=False,
        )

    @staticmethod
    def _build_filename(report, label, extension):
        safe_center = ReportFileService._slugify(report.cdc.name)
        safe_label = ReportFileService._slugify(label)
        return f'q{report.quarter}_{report.year}_{safe_center}_{safe_label}_{report.id}.{extension}'

    @staticmethod
    def _slugify(value):
        normalized = re.sub(r'[^a-zA-Z0-9]+', '-', (value or '').strip().lower())
        return normalized.strip('-') or 'report'

    @staticmethod
    def _render_quarterly_report_html(report, definition):
        payload = report.payload or {}
        metadata = payload.get('report_meta') or {}
        fields = payload.get('fields') or {}
        center_name = metadata.get('center_name') or report.cdc.name
        barangay_name = metadata.get('barangay_name') or getattr(report.cdc.barangay, 'name', 'Unknown')
        cdw_name = metadata.get('cdw_name') or getattr(report.submitted_by, 'username', 'Unknown')
        reporting_period = metadata.get('reporting_period') or f'Q{report.quarter} {report.year}'

        sections_markup = []
        for section in definition['sections']:
            rows = []
            for field in section['fields']:
                rows.append(
                    f"""
                    <tr>
                      <th>{escape(field['label'])}</th>
                      <td>{ReportFileService._format_value(fields.get(field['key']))}</td>
                    </tr>
                    """
                )

            sections_markup.append(
                f"""
                <section class="section">
                  <h2>{escape(section['title'])}</h2>
                  <table>
                    <tbody>
                      {''.join(rows)}
                    </tbody>
                  </table>
                </section>
                """
            )

        return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>{escape(report.title or definition['label'])}</title>
  <style>
    body {{
      font-family: 'Segoe UI', Arial, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
      margin: 0;
      padding: 32px;
    }}
    .page {{
      max-width: 980px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #dbe4f0;
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 18px 45px rgba(15, 23, 42, 0.08);
    }}
    .hero {{
      background: linear-gradient(135deg, #0f4b94, #0ea5e9);
      color: white;
      padding: 32px;
    }}
    .hero h1 {{
      margin: 8px 0 0;
      font-size: 32px;
    }}
    .hero p {{
      margin: 12px 0 0;
      font-size: 14px;
      color: rgba(255, 255, 255, 0.9);
    }}
    .meta {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      padding: 24px 32px 8px;
    }}
    .meta-card {{
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 16px;
    }}
    .meta-card .label {{
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #64748b;
    }}
    .meta-card .value {{
      margin-top: 10px;
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      white-space: pre-wrap;
    }}
    .summary {{
      margin: 8px 32px 0;
      padding: 18px 20px;
      border: 1px solid #dbeafe;
      background: #eff6ff;
      border-radius: 18px;
    }}
    .summary .label {{
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #1d4ed8;
      font-weight: 700;
    }}
    .summary .value {{
      margin-top: 10px;
      font-size: 14px;
      line-height: 1.7;
      color: #1e293b;
      white-space: pre-wrap;
    }}
    .content {{
      padding: 12px 32px 32px;
    }}
    .section {{
      margin-top: 24px;
    }}
    .section h2 {{
      margin: 0 0 12px;
      font-size: 20px;
      color: #0f4b94;
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      overflow: hidden;
      background: #ffffff;
    }}
    th, td {{
      border-bottom: 1px solid #e2e8f0;
      padding: 14px 16px;
      text-align: left;
      vertical-align: top;
      font-size: 14px;
      line-height: 1.6;
    }}
    th {{
      width: 34%;
      background: #f8fafc;
      color: #334155;
      font-weight: 700;
    }}
    td {{
      color: #0f172a;
      white-space: pre-wrap;
    }}
    tr:last-child th, tr:last-child td {{
      border-bottom: none;
    }}
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div style="font-size:12px; text-transform:uppercase; letter-spacing:0.18em;">CSWDO Quarterly Submission</div>
      <h1>{escape(definition['label'])}</h1>
      <p>{escape(definition['description'])}</p>
    </div>

    <div class="meta">
      <div class="meta-card"><div class="label">Center Name</div><div class="value">{escape(center_name)}</div></div>
      <div class="meta-card"><div class="label">Barangay</div><div class="value">{escape(barangay_name)}</div></div>
      <div class="meta-card"><div class="label">CDW Name</div><div class="value">{escape(cdw_name)}</div></div>
      <div class="meta-card"><div class="label">Reporting Period</div><div class="value">{escape(reporting_period)}</div></div>
      <div class="meta-card"><div class="label">Submitted On</div><div class="value">{escape(report.submitted_on.strftime('%Y-%m-%d %H:%M')) if report.submitted_on else ''}</div></div>
      <div class="meta-card"><div class="label">Generated File</div><div class="value">Automatically prepared for CSWDO records</div></div>
    </div>

    <div class="summary">
      <div class="label">Submission Summary</div>
      <div class="value">{escape(report.summary or 'No additional summary was provided.')}</div>
    </div>

    <div class="content">
      {''.join(sections_markup)}
    </div>
  </div>
</body>
</html>"""

    @staticmethod
    def _render_quarterly_report_pdf(report, definition):
        payload = report.payload or {}
        metadata = payload.get('report_meta') or {}
        fields = payload.get('fields') or {}
        center_name = metadata.get('center_name') or report.cdc.name
        barangay_name = metadata.get('barangay_name') or getattr(report.cdc.barangay, 'name', 'Unknown')
        cdw_name = metadata.get('cdw_name') or getattr(report.submitted_by, 'username', 'Unknown')
        reporting_period = metadata.get('reporting_period') or f'Q{report.quarter} {report.year}'

        lines = [
            'CSWDO QUARTERLY SUBMISSION',
            definition['label'].upper(),
            '',
            f'Center Name: {center_name}',
            f'Barangay: {barangay_name}',
            f'CDW Name: {cdw_name}',
            f'Reporting Period: {reporting_period}',
            f'Submitted On: {report.submitted_on.strftime("%Y-%m-%d %H:%M") if report.submitted_on else ""}',
            '',
            'Submission Summary:',
        ]
        lines.extend(ReportFileService._wrap_text(report.summary or 'No additional summary was provided.'))

        for section in definition['sections']:
            lines.extend(['', section['title'].upper()])
            for field in section['fields']:
                value = ReportFileService._text_value(fields.get(field['key']))
                wrapped_value = ReportFileService._wrap_text(value, width=74)
                if wrapped_value:
                    lines.append(f'{field["label"]}: {wrapped_value[0]}')
                    for continuation in wrapped_value[1:]:
                        lines.append(f'  {continuation}')
                else:
                    lines.append(f'{field["label"]}: Not provided')

        pages = ReportFileService._paginate_lines(lines, lines_per_page=46)
        return ReportFileService._build_pdf_from_pages(pages)

    @staticmethod
    def _format_value(value):
        if value in [None, '', [], {}]:
            return '<span style="color:#94a3b8;">Not provided</span>'
        if isinstance(value, bool):
            return 'Yes' if value else 'No'
        if isinstance(value, list):
            return escape(', '.join(str(item) for item in value if item not in [None, '']))
        return escape(str(value))

    @staticmethod
    def _text_value(value):
        if value in [None, '', [], {}]:
            return 'Not provided'
        if isinstance(value, bool):
            return 'Yes' if value else 'No'
        if isinstance(value, list):
            return ', '.join(str(item) for item in value if item not in [None, '']) or 'Not provided'
        return str(value)

    @staticmethod
    def _wrap_text(value, width=82):
        text = ReportFileService._sanitize_pdf_text(value)
        parts = str(text).splitlines() or ['']
        wrapped = []
        for part in parts:
            wrapped.extend(textwrap.wrap(part, width=width) or [''])
        return wrapped

    @staticmethod
    def _paginate_lines(lines, lines_per_page=46):
        pages = []
        current_page = []
        for line in lines:
            current_page.append(line)
            if len(current_page) >= lines_per_page:
                pages.append(current_page)
                current_page = []
        if current_page:
            pages.append(current_page)
        return pages or [['No content available']]

    @staticmethod
    def _build_pdf_from_pages(pages):
        objects = []

        def add_object(content):
            objects.append(content)
            return len(objects)

        font_obj = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        content_obj_ids = []
        page_obj_ids = []

        for page_lines in pages:
            stream = ReportFileService._build_page_stream(page_lines)
            content_obj_ids.append(
                add_object(
                    f"<< /Length {len(stream)} >>\nstream\n".encode('latin-1') + stream + b"\nendstream"
                )
            )
            page_obj_ids.append(None)

        pages_obj_id = add_object(b"")

        for index, content_obj_id in enumerate(content_obj_ids):
            page_obj_ids[index] = add_object(
                (
                    f"<< /Type /Page /Parent {pages_obj_id} 0 R /MediaBox [0 0 612 792] "
                    f"/Resources << /Font << /F1 {font_obj} 0 R >> >> /Contents {content_obj_id} 0 R >>"
                ).encode('latin-1')
            )

        kids = ' '.join(f'{page_id} 0 R' for page_id in page_obj_ids)
        objects[pages_obj_id - 1] = (
            f"<< /Type /Pages /Count {len(page_obj_ids)} /Kids [{kids}] >>"
        ).encode('latin-1')
        catalog_obj = add_object(f"<< /Type /Catalog /Pages {pages_obj_id} 0 R >>".encode('latin-1'))

        pdf = b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'
        offsets = [0]
        for index, obj in enumerate(objects, start=1):
            offsets.append(len(pdf))
            pdf += f'{index} 0 obj\n'.encode('latin-1') + obj + b'\nendobj\n'

        xref_offset = len(pdf)
        pdf += f'xref\n0 {len(objects) + 1}\n'.encode('latin-1')
        pdf += b'0000000000 65535 f \n'
        for offset in offsets[1:]:
            pdf += f'{offset:010d} 00000 n \n'.encode('latin-1')
        pdf += (
            f'trailer\n<< /Size {len(objects) + 1} /Root {catalog_obj} 0 R >>\nstartxref\n{xref_offset}\n%%EOF'
        ).encode('latin-1')
        return pdf

    @staticmethod
    def _build_page_stream(lines):
        commands = ['BT', '/F1 11 Tf', '14 TL', '50 760 Td']
        for line in lines:
            escaped = ReportFileService._escape_pdf_string(ReportFileService._sanitize_pdf_text(line))
            commands.append(f'({escaped}) Tj')
            commands.append('T*')
        commands.append('ET')
        return '\n'.join(commands).encode('latin-1')

    @staticmethod
    def _sanitize_pdf_text(value):
        text = str(value or '')
        return text.encode('latin-1', 'replace').decode('latin-1')

    @staticmethod
    def _escape_pdf_string(value):
        return value.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
