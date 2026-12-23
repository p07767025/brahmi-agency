
import React, { useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import htmlDocx from "html-docx-js/dist/html-docx";
import { saveAs } from "file-saver";
import "./Invoice.css";

const Invoice = () => {

  // PRODUCT TABLE COLUMNS
  const columns = [
    "MFG",
    "PRODUCT NAME",
    "BATCH NO",
    "HSN",
    "EXP DATE",
    "SALE QTY",
    "QTY",
    "FREE",
    "TRP",
    "MRP",
    "GST",
    "GROSS VALUE"
  ];

  const [rows, setRows] = useState([
    columns.map(() => "")
  ]);

  const [manualRound, setManualRound] = useState("");
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [cashDiscount, setCashDiscount] = useState(4);
  const [showDistributor, setShowDistributor] = useState(false);

  // ADD ROW
  const addRow = () => {
    setRows(prev => [
      ...prev,
      columns.map(() => "")
    ]);
  };

  // DELETE ROW
  const deleteRow = () => {
    setRows(prev =>
      prev.length > 1
        ? prev.slice(0, -1)
        : prev
    );
  };

  // HANDLE INPUT CHANGE
  const handleChange = (r, c, value) => {
    setRows(prev =>
      prev.map((row, i) =>
        i === r
          ? row.map((cell, j) =>
              j === c ? value : cell
            )
          : row
      )
    );
  };

  // NUMBER TO WORDS - INDIAN SYSTEM
  const numberToWords = (num) => {

    if (num === 0) return "Zero";

    const ones = [
      "", "One", "Two", "Three", "Four",
      "Five", "Six", "Seven", "Eight", "Nine",
      "Ten", "Eleven", "Twelve", "Thirteen",
      "Fourteen", "Fifteen", "Sixteen",
      "Seventeen", "Eighteen", "Nineteen"
    ];

    const tens = [
      "", "", "Twenty", "Thirty", "Forty",
      "Fifty", "Sixty", "Seventy",
      "Eighty", "Ninety"
    ];

    const convert = (n) => {

      let str = "";

      if (n >= 10000000) {
        str += convert(Math.floor(n / 10000000)) + " Crore ";
        n %= 10000000;
      }

      if (n >= 100000) {
        str += convert(Math.floor(n / 100000)) + " Lakh ";
        n %= 100000;
      }

      if (n >= 1000) {
        str += convert(Math.floor(n / 1000)) + " Thousand ";
        n %= 1000;
      }

      if (n >= 100) {
        str += ones[Math.floor(n / 100)] + " Hundred ";
        n %= 100;
      }

      if (n >= 20) {
        str += tens[Math.floor(n / 10)] + " ";
        n %= 10;
      }

      if (n > 0) {
        str += ones[n] + " ";
      }

      return str;
    };

    return convert(num).replace(/\s+/g, " ").trim();
  };

  // INVOICE CALCULATION
  const calculate = () => {

    let sub = 0;

    rows.forEach(row => {

      // SALE QTY
      const qty = parseFloat(row[5]) || 0;

      // TRP
      const trp = parseFloat(row[8]) || 0;

      // ITEM GST
      const itemGst = parseFloat(row[10]) || 0;

      // GROSS VALUE
      const gross = row[11] !== ""
        ? (parseFloat(row[11]) || 0)
        : qty * trp * (1 + itemGst / 100);

      sub += gross;

    });

    // CASH DISCOUNT
    const cash =
      paymentMode === "CASH"
        ? sub * cashDiscount / 100
        : 0;

    const taxableAmount = sub - cash;

    // COMBINED GST 5%
    const gst = taxableAmount * 0.05;

    const beforeRound = taxableAmount + gst;

    // AUTO ROUND OFF
    const autoRound =
      Math.round(beforeRound) - beforeRound;

    const round =
      manualRound !== ""
        ? parseFloat(manualRound) || 0
        : autoRound;

    const total = beforeRound + round;

    return {
      sub,
      cash,
      gst,
      round,
      total
    };
  };

  const s = calculate();

  // PDF EXPORT
  const exportPDF = async () => {

    const el = document.getElementById("invoice");

    if (!el) return;

    const canvas = await html2canvas(el, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true
    });

    const img = canvas.toDataURL("image/png");

    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 5;

    const width = pageWidth - margin * 2;
    const height = canvas.height * width / canvas.width;

    const usableHeight = pageHeight - margin * 2;

    let remaining = height;
    let position = margin;

    pdf.addImage(
      img,
      "PNG",
      margin,
      position,
      width,
      height
    );

    remaining -= usableHeight;

    while (remaining > 0) {

      pdf.addPage();

      position = margin - (height - remaining);

      pdf.addImage(
        img,
        "PNG",
        margin,
        position,
        width,
        height
      );

      remaining -= usableHeight;
    }

    pdf.save("Brahmi-Agency-Invoice.pdf");
  };

  // WORD EXPORT
  const exportWord = () => {

    const el = document.getElementById("invoice");

    if (!el) return;

    const blob = htmlDocx.asBlob(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">

        <style>
          body {
            font-family: Arial;
            color: black;
            background: white;
          }

          table {
            border-collapse: collapse;
            width: 100%;
          }

          td, th {
            border: 1px solid black;
            padding: 6px;
          }
        </style>

      </head>

      <body>
        ${el.outerHTML}
      </body>

      </html>
    `);

    saveAs(blob, "Brahmi-Agency-Invoice.docx");
  };

  // AMOUNT IN WORDS
  const rupees = Math.floor(
    Math.max(0, s.total)
  );

  const paise = Math.round(
    (Math.max(0, s.total) - rupees) * 100
  );

  let amountInWords = numberToWords(rupees);

  if (paise > 0) {
    amountInWords +=
      ` and ${numberToWords(paise)} Paise`;
  }

  amountInWords += " Only";

  // AUTO GROSS VALUE
  const getGrossValue = (row, cell) => {

    if (cell !== "") {
      return cell;
    }

    const qty = parseFloat(row[5]) || 0;
    const trp = parseFloat(row[8]) || 0;
    const itemGst = parseFloat(row[10]) || 0;

    return qty && trp
      ? (
          qty *
          trp *
          (1 + itemGst / 100)
        ).toFixed(2)
      : "";
  };

  return (

    <div className="invoice-app">

      {/* TOP TOOLBAR */}

      <div className="invoice-toolbar">

        <div className="toolbar-left">

          <h2>BRAHMI AGENCY</h2>

          <p>Invoice Management</p>

        </div>

        <div className="toolbar-actions">

          <button onClick={addRow}>
            + Add Row
          </button>

          <button onClick={deleteRow}>
            − Delete Row
          </button>

          <button
            onClick={() =>
              setShowDistributor(!showDistributor)
            }
          >
            {showDistributor
              ? "Hide Distributor"
              : "Show Distributor"}
          </button>

          <button onClick={exportPDF}>
            Download PDF
          </button>

          <button onClick={exportWord}>
            Download Word
          </button>

        </div>

      </div>

      {/* PAYMENT CONTROLS */}

      <div className="payment-toolbar">

        <span className="payment-label">
          PAYMENT MODE
        </span>

        <button
          className={
            paymentMode === "CASH"
              ? "selected"
              : ""
          }
          onClick={() => setPaymentMode("CASH")}
        >
          CASH
        </button>

        <button
          className={
            paymentMode === "CREDIT"
              ? "selected"
              : ""
          }
          onClick={() => setPaymentMode("CREDIT")}
        >
          CREDIT
        </button>

        {paymentMode === "CASH" && (

          <div className="discount-options">

            <span>Cash Discount:</span>

            {[0, 3, 4, 5, 10].map(value => (

              <button
                key={value}
                className={
                  cashDiscount === value
                    ? "selected"
                    : ""
                }
                onClick={() =>
                  setCashDiscount(value)
                }
              >
                {value}%
              </button>

            ))}

          </div>

        )}

      </div>

      {/* WHITE INVOICE PAPER */}

      <div className="invoice-paper" id="invoice">

        {/* COMPANY HEADER */}

        <div className="company-header">

          <h1>BRAHMI AGENCY</h1>

          {showDistributor && (
            <h3>AYURVEDIC MEDICINE DISTRIBUTORS</h3>
          )}

          <p>
            HNO 416 NEAR VITHAL HARIMANDIR CHAVANI ONI
          </p>

          <p>
            HOSAYALLAPUR DHARWAD 580001
          </p>

          <p>
            GST IN: 29AENPH7314B1ZM
          </p>

          <p>
            MOBILE NO: 9945349257
          </p>

          <h2>TAX INVOICE</h2>

        </div>

        {/* BILL AND INVOICE DETAILS */}

        <div className="invoice-details">

          <div className="detail-box">

            <h3>Bill To</h3>

            <div
              className="editable-area"
              contentEditable
              suppressContentEditableWarning
            />

          </div>

          <div className="detail-box">

            <h3>Invoice Details</h3>

            <div className="detail-line">

              <b>Invoice No:</b>

              <span
                contentEditable
                suppressContentEditableWarning
              />

            </div>

            <div className="detail-line">

              <b>Date:</b>

              <span
                contentEditable
                suppressContentEditableWarning
              />

            </div>

            <div
              className="editable-area small"
              contentEditable
              suppressContentEditableWarning
            />

          </div>

        </div>

        {/* PRODUCT TABLE */}

        <div className="table-wrapper">

          <table className="product-table">

            <thead>

              <tr>
                {columns.map(col => (
                  <th key={col}>
                    {col}
                  </th>
                ))}
              </tr>

            </thead>

            <tbody>

              {rows.map((row, i) => (

                <tr key={i}>

                  {row.map((cell, j) => (

                    <td key={j}>

                      <input
                        type="text"
                        inputMode={
                          [5, 6, 7, 8, 9, 10, 11].includes(j)
                            ? "decimal"
                            : "text"
                        }
                        value={
                          j === 11
                            ? getGrossValue(row, cell)
                            : cell
                        }
                        onChange={e =>
                          handleChange(
                            i,
                            j,
                            e.target.value
                          )
                        }
                      />

                    </td>

                  ))}

                </tr>

              ))}

            </tbody>

          </table>

        </div>

        {/* SUMMARY */}

        <div className="summary-section">

          <table className="summary-table">

            <tbody>

              <tr>
                <td>SUB TOTAL</td>
                <td>{s.sub.toFixed(2)}</td>
              </tr>

              {paymentMode === "CASH" && (

                <tr>
                  <td>
                    CASH DISCOUNT ({cashDiscount}%)
                  </td>

                  <td>
                    {s.cash.toFixed(2)}
                  </td>
                </tr>

              )}

              {/* SINGLE GST 5% ROW */}

              <tr>
                <td>GST 5%</td>
                <td>{s.gst.toFixed(2)}</td>
              </tr>

              <tr>

                <td>ROUND OFF</td>

                <td>

                  <input
                    type="number"
                    step="0.01"
                    value={manualRound}
                    placeholder={s.round.toFixed(2)}
                    onChange={e =>
                      setManualRound(e.target.value)
                    }
                  />

                </td>

              </tr>

              <tr className="total-row">

                <td>GRAND TOTAL</td>

                <td>
                  ₹ {s.total.toFixed(2)}
                </td>

              </tr>

              <tr>
                <td>PAYMENT MODE</td>
                <td>{paymentMode}</td>
              </tr>

            </tbody>

          </table>

        </div>

        {/* AMOUNT IN WORDS */}

        <div className="amount-words">

          <b>Amount in Words:</b>

          <p>{amountInWords}</p>

        </div>

        {/* FOOTER */}

        <div className="invoice-footer">

          <p>
            A/C.306221010000013 UNION BANK
            IFS CODE UBIN0930628 DWD
          </p>

          <div className="signature-area">

            <div>
              <p>Customer Signature</p>
            </div>

            <div>
              <p>FOR : BRAHMI AGENCY</p>

              <br />

              <p>Authorized Signature</p>
            </div>

          </div>

        </div>

      </div>

    </div>

  );

};

export default Invoice;
