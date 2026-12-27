import pymupdf
from docx import Document as DocxDocument


def extract_pdf_text(uploaded_file):
    file_bytes = uploaded_file.read()

    with pymupdf.open(stream=file_bytes, filetype="pdf") as doc:
        extracted_text = ""

        for page in doc:
            extracted_text += page.get_text()

        return extracted_text


def extract_docx_text(uploaded_file):
    doc = DocxDocument(uploaded_file)
    extracted_text = ""

    for paragraph in doc.paragraphs:
        if paragraph.text.strip():
            extracted_text += paragraph.text + "\n"

    for table in doc.tables:
        for row in table.rows:
            row_text = []

            for cell in row.cells:
                if cell.text.strip():
                    row_text.append(cell.text.strip())

            if row_text:
                extracted_text += " | ".join(row_text) + "\n"

    return extracted_text


def extract_txt_text(uploaded_file):
    file_bytes = uploaded_file.read()
    extracted_text = file_bytes.decode("utf-8")

    return extracted_text

def extract_document_text(uploaded_file, file_type):

    if file_type == "PDF":
        return extract_pdf_text(uploaded_file)

    elif file_type == "DOCX":
        return extract_docx_text(uploaded_file)

    elif file_type == "TEXT":
        return extract_txt_text(uploaded_file)

    else:
        raise ValueError("Unsupported file type")