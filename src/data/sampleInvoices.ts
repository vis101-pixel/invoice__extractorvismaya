import type { SampleInvoice } from '../types/invoice.ts';

export const SAMPLE_INVOICES: SampleInvoice[] = [
  // =========================================================================
  // 10 VALID SAMPLE INVOICES
  // =========================================================================
  {
    id: 'sample-01',
    fileName: 'northwind_cloud_INV-2026-1042.txt',
    label: 'Cloud Hosting Monthly Bill',
    vendorDisplay: 'Northwind Cloud Services',
    industry: 'Cloud Infrastructure',
    currency: 'USD',
    layout: 'modern',
    category: 'valid',
    expectedNote: 'All line items, subtotal, tax (8.5%), and grand total match.',
    preview: {
      headerTitle: 'Northwind Cloud Services',
      headerAddress: '500 Terry Ave N, Suite 400, Seattle, WA 98109',
      headerMeta: 'billing@northwindcloud.example · Tax ID: 91-4820193',
      billTo: 'Cascadia Analytics Inc., 210 Pine St, Seattle, WA 98101',
      invoiceNumber: 'INV-2026-1042',
      invoiceDate: '2026-11-01',
      dueDate: '2026-12-01',
      items: [
        { description: 'Dedicated Compute Cluster (vCPU-32)', qty: '2', unitPrice: '$420.00', total: '$840.00' },
        { description: 'Managed PostgreSQL Storage (TB)', qty: '3', unitPrice: '$115.00', total: '$345.00' },
        { description: 'Outbound Bandwidth Overage (GB)', qty: '500', unitPrice: '$0.09', total: '$45.00' },
      ],
      subtotal: '$1,230.00',
      taxLabel: 'Sales Tax (8.5%)',
      tax: '$104.55',
      grandTotal: '$1,334.55',
      footerNote: 'Payment terms: Net 30. Currency: USD. Wire instructions on file.',
    },
    rawText: `INVOICE
Northwind Cloud Services
500 Terry Ave N, Suite 400, Seattle, WA 98109
billing@northwindcloud.example | Tax ID: 91-4820193

Bill To: Cascadia Analytics Inc., 210 Pine St, Seattle, WA 98101

Invoice Number: INV-2026-1042
Invoice Date: 2026-11-01
Due Date: 2026-12-01
Currency: USD

Line Items:
1. Dedicated Compute Cluster (vCPU-32) | Qty: 2 | Unit Price: $420.00 | Line Total: $840.00
2. Managed PostgreSQL Storage (TB) | Qty: 3 | Unit Price: $115.00 | Line Total: $345.00
3. Outbound Bandwidth Overage (GB) | Qty: 500 | Unit Price: $0.09 | Line Total: $45.00

Subtotal: $1,230.00
Sales Tax (8.5%): $104.55
Grand Total: $1,334.55

Payment terms: Net 30.`,
  },
  {
    id: 'sample-02',
    fileName: 'harborview_office_HO-88419.txt',
    label: 'Office Furniture & Stationery',
    vendorDisplay: 'Harborview Office Supply Co.',
    industry: 'Office Supplies',
    currency: 'USD',
    layout: 'classic',
    category: 'valid',
    expectedNote: 'All 4 line items, subtotal, 6% tax, and grand total match.',
    preview: {
      headerTitle: 'Harborview Office Supply Co.',
      headerAddress: '1180 Atlantic Wharf, Boston, MA 02210',
      headerMeta: 'accounts@harborviewsupply.example · PO Ref: #4491',
      billTo: 'Beacon Hill Education Group, 74 Tremont St, Boston, MA 02108',
      invoiceNumber: 'HO-88419',
      invoiceDate: '2026-11-05',
      dueDate: '2026-11-20',
      items: [
        { description: 'Ergonomic Mesh Task Chair', qty: '4', unitPrice: '$289.50', total: '$1,158.00' },
        { description: 'Copy Paper Case (5,000 Sheets)', qty: '6', unitPrice: '$42.00', total: '$252.00' },
        { description: 'Dual Monitor Desk Arm', qty: '4', unitPrice: '$68.75', total: '$275.00' },
        { description: 'Dry-Erase Whiteboard Markers (12-pk)', qty: '5', unitPrice: '$11.20', total: '$56.00' },
      ],
      subtotal: '$1,741.00',
      taxLabel: 'MA Sales Tax (6.0%)',
      tax: '$104.46',
      grandTotal: '$1,845.46',
      footerNote: 'Thank you for your business. Please reference HO-88419 on payment.',
    },
    rawText: `HARBORVIEW OFFICE SUPPLY CO.
1180 Atlantic Wharf, Boston, MA 02210
COMMERCIAL INVOICE

Invoice No: HO-88419
Date Issued: November 5, 2026
Payment Due: November 20, 2026
Currency: USD

Customer: Beacon Hill Education Group, 74 Tremont St, Boston, MA 02108

Description                              Qty    Unit Price    Amount
Ergonomic Mesh Task Chair                 4       $289.50    $1,158.00
Copy Paper Case (5,000 Sheets)            6        $42.00      $252.00
Dual Monitor Desk Arm                     4        $68.75      $275.00
Dry-Erase Whiteboard Markers (12-pk)      5        $11.20       $56.00

Subtotal: $1,741.00
MA Sales Tax (6.0%): $104.46
Total Due: $1,845.46`,
  },
  {
    id: 'sample-03',
    fileName: 'bluebell_coffee_RCP-40912.txt',
    label: 'Wholesale Cafe Receipt',
    vendorDisplay: 'Bluebell Coffee Roasters',
    industry: 'Food & Beverage',
    currency: 'USD',
    layout: 'receipt',
    category: 'valid',
    expectedNote: 'Tax-exempt wholesale receipt with valid totals.',
    preview: {
      headerTitle: 'Bluebell Coffee Roasters',
      headerAddress: '814 SE Hawthorne Blvd, Portland, OR 97214',
      headerMeta: 'Tel: (503) 555-0194 · Register #2',
      billTo: 'Walk-in Wholesale · Pantry Account #18',
      invoiceNumber: 'RCP-40912',
      invoiceDate: '2026-11-08',
      dueDate: null,
      items: [
        { description: 'House Espresso Whole Bean (5 lb)', qty: '3', unitPrice: '$58.00', total: '$174.00' },
        { description: 'Single Origin Ethiopia (2 lb)', qty: '4', unitPrice: '$29.50', total: '$118.00' },
        { description: 'Unbleached Cone Filters (500 ct)', qty: '2', unitPrice: '$18.25', total: '$36.50' },
      ],
      subtotal: '$328.50',
      taxLabel: 'Tax (OR Exempt 0%)',
      tax: '$0.00',
      grandTotal: '$328.50',
      footerNote: 'PAID — Visa ending in 4821. No due date required.',
    },
    rawText: `*** SALES RECEIPT ***
Bluebell Coffee Roasters
814 SE Hawthorne Blvd, Portland, OR 97214
Tel: (503) 555-0194

Receipt #: RCP-40912
Date: 11/08/2026
Currency: USD

3 x House Espresso Whole Bean (5 lb) @ $58.00 = $174.00
4 x Single Origin Ethiopia (2 lb) @ $29.50 = $118.00
2 x Unbleached Cone Filters (500 ct) @ $18.25 = $36.50

SUBTOTAL: $328.50
TAX (0%): $0.00
GRAND TOTAL: $328.50
PAID: VISA ****4821`,
  },
  {
    id: 'sample-04',
    fileName: 'kestrel_design_KDS-2026-019.txt',
    label: 'UX Design Retainer Invoice',
    vendorDisplay: 'Kestrel Design Studio',
    industry: 'Creative Services',
    currency: 'USD',
    layout: 'minimal',
    category: 'valid',
    expectedNote: 'Service invoice with hourly rates and zero tax.',
    preview: {
      headerTitle: 'Kestrel Design Studio',
      headerAddress: '330 N Wabash Ave, Floor 12, Chicago, IL 60611',
      headerMeta: 'finance@kestreldesign.example',
      billTo: 'Midwest Transit Portal LLC, 120 S LaSalle St, Chicago, IL',
      invoiceNumber: 'KDS-2026-019',
      invoiceDate: '2026-11-10',
      dueDate: '2026-12-10',
      items: [
        { description: 'Checkout Flow UX Audit (hours)', qty: '12', unitPrice: '$150.00', total: '$1,800.00' },
        { description: 'Responsive Component Specs (hours)', qty: '18', unitPrice: '$140.00', total: '$2,520.00' },
        { description: 'Stakeholder Workshop Facilitation (hours)', qty: '4', unitPrice: '$175.00', total: '$700.00' },
      ],
      subtotal: '$5,020.00',
      taxLabel: 'Tax (Services 0%)',
      tax: '$0.00',
      grandTotal: '$5,020.00',
      footerNote: 'ACH Routing available upon request. Net 30 days.',
    },
    rawText: `Kestrel Design Studio
330 N Wabash Ave, Floor 12, Chicago, IL 60611

Invoice #: KDS-2026-019
Issued: 2026-11-10
Due: 2026-12-10
Currency: USD

Client: Midwest Transit Portal LLC

Services Provided:
- Checkout Flow UX Audit (hours): 12 hrs at $150.00/hr = $1,800.00
- Responsive Component Specs (hours): 18 hrs at $140.00/hr = $2,520.00
- Stakeholder Workshop Facilitation (hours): 4 hrs at $175.00/hr = $700.00

Subtotal: $5,020.00
Tax: $0.00
Amount Due: $5,020.00`,
  },
  {
    id: 'sample-05',
    fileName: 'summit_freight_SFL-772304.txt',
    label: 'Regional Freight Shipment',
    vendorDisplay: 'Summit Freight Logistics',
    industry: 'Logistics & Shipping',
    currency: 'USD',
    layout: 'ledger',
    category: 'valid',
    expectedNote: 'Pallet shipping charges with 5% tax accurately summed.',
    preview: {
      headerTitle: 'Summit Freight Logistics',
      headerAddress: '4900 Vasquez Blvd, Denver, CO 80216',
      headerMeta: 'MC-894120 · ar@summitfreight.example',
      billTo: 'Front Range Solar Supply, 900 Pearl St, Boulder, CO 80302',
      invoiceNumber: 'SFL-772304',
      invoiceDate: '2026-11-12',
      dueDate: '2026-11-27',
      items: [
        { description: 'Regional LTL Pallet Transport', qty: '6', unitPrice: '$215.00', total: '$1,290.00' },
        { description: 'Liftgate Delivery Service', qty: '2', unitPrice: '$95.00', total: '$190.00' },
        { description: 'Fuel Surcharge Adjustment', qty: '6', unitPrice: '$24.50', total: '$147.00' },
      ],
      subtotal: '$1,627.00',
      taxLabel: 'Freight Tax (5.0%)',
      tax: '$81.35',
      grandTotal: '$1,708.35',
      footerNote: 'BOL #992014 signed on delivery. Net 15 terms.',
    },
    rawText: `SUMMIT FREIGHT LOGISTICS
FREIGHT BILL / INVOICE
4900 Vasquez Blvd, Denver, CO 80216

Invoice Number: SFL-772304
Invoice Date: 2026-11-12
Due Date: 2026-11-27
Currency: USD

Bill To: Front Range Solar Supply, 900 Pearl St, Boulder, CO 80302

Charges:
Regional LTL Pallet Transport | Qty 6 | Rate $215.00 | Total $1,290.00
Liftgate Delivery Service | Qty 2 | Rate $95.00 | Total $190.00
Fuel Surcharge Adjustment | Qty 6 | Rate $24.50 | Total $147.00

Subtotal: $1,627.00
Freight Tax (5%): $81.35
Grand Total: $1,708.35`,
  },
  {
    id: 'sample-06',
    fileName: 'eurotech_precision_ET-2026-3310.txt',
    label: 'European Sensor Equipment (EUR)',
    vendorDisplay: 'EuroTech Precision GmbH',
    industry: 'Manufacturing',
    currency: 'EUR',
    layout: 'modern',
    category: 'valid',
    expectedNote: 'Multi-currency EUR invoice with 19% VAT verified.',
    preview: {
      headerTitle: 'EuroTech Precision GmbH',
      headerAddress: 'Industriestrasse 42, 80939 Munich, Germany',
      headerMeta: 'USt-IdNr: DE304918275 · billing@eurotech.example',
      billTo: 'Alpine Robotics AG, Technoparkstrasse 1, Zurich',
      invoiceNumber: 'ET-2026-3310',
      invoiceDate: '2026-11-14',
      dueDate: '2026-12-14',
      items: [
        { description: 'Optical Pressure Sensor PS-400', qty: '10', unitPrice: '€185.00', total: '€1,850.00' },
        { description: 'Stainless Mounting Flange Kit', qty: '10', unitPrice: '€27.40', total: '€274.00' },
        { description: 'ISO Factory Calibration Certificate', qty: '2', unitPrice: '€145.00', total: '€290.00' },
      ],
      subtotal: '€2,414.00',
      taxLabel: 'VAT / MwSt (19%)',
      tax: '€458.66',
      grandTotal: '€2,872.66',
      footerNote: 'SEPA transfer in EUR within 30 days of invoice date.',
    },
    rawText: `EuroTech Precision GmbH
Industriestrasse 42, 80939 Munich, Germany
VAT ID: DE304918275

INVOICE: ET-2026-3310
Invoice Date: 14.11.2026
Due Date: 14.12.2026
Currency: EUR

Bill To: Alpine Robotics AG

Items:
1. Optical Pressure Sensor PS-400 — Qty: 10, Unit Price: 185.00 EUR, Line Total: 1,850.00 EUR
2. Stainless Mounting Flange Kit — Qty: 10, Unit Price: 27.40 EUR, Line Total: 274.00 EUR
3. ISO Factory Calibration Certificate — Qty: 2, Unit Price: 145.00 EUR, Line Total: 290.00 EUR

Subtotal: 2,414.00 EUR
VAT (19%): 458.66 EUR
Grand Total: 2,872.66 EUR`,
  },
  {
    id: 'sample-07',
    fileName: 'brighton_legal_BLP-2026-0512.txt',
    label: 'Corporate Legal Advisory (GBP)',
    vendorDisplay: 'Brighton Legal Partners LLP',
    industry: 'Legal Services',
    currency: 'GBP',
    layout: 'classic',
    category: 'valid',
    expectedNote: 'GBP invoice with decimal hours (5.5 × 320) and 20% VAT.',
    preview: {
      headerTitle: 'Brighton Legal Partners LLP',
      headerAddress: '18 Bishopsgate, London EC2N 4BQ, United Kingdom',
      headerMeta: 'VAT Reg: GB 741 9204 11 · accounts@brightonlegal.example',
      billTo: 'Thames FinOps Ltd., 40 Bank Street, London E14 5NR',
      invoiceNumber: 'BLP-2026-0512',
      invoiceDate: '2026-11-18',
      dueDate: '2026-12-18',
      items: [
        { description: 'Commercial Lease Review (hours)', qty: '5.5', unitPrice: '£320.00', total: '£1,760.00' },
        { description: 'Vendor DPA Amendment Drafting (hours)', qty: '3', unitPrice: '£290.00', total: '£870.00' },
        { description: 'Companies House Filing Fee', qty: '1', unitPrice: '£50.00', total: '£50.00' },
      ],
      subtotal: '£2,680.00',
      taxLabel: 'UK VAT (20%)',
      tax: '£536.00',
      grandTotal: '£3,216.00',
      footerNote: 'Matter Ref: TF-2026-88. Payable in GBP via BACS/CHAPS.',
    },
    rawText: `BRIGHTON LEGAL PARTNERS LLP
18 Bishopsgate, London EC2N 4BQ, United Kingdom

FEE NOTE / TAX INVOICE
Invoice Number: BLP-2026-0512
Invoice Date: 2026-11-18
Due Date: 2026-12-18
Currency: GBP

Client: Thames FinOps Ltd.

Line Items:
- Commercial Lease Review (hours) | Qty: 5.5 | Rate: £320.00 | Total: £1,760.00
- Vendor DPA Amendment Drafting (hours) | Qty: 3 | Rate: £290.00 | Total: £870.00
- Companies House Filing Fee | Qty: 1 | Rate: £50.00 | Total: £50.00

Net Subtotal: £2,680.00
UK VAT (20%): £536.00
Total Payable: £3,216.00`,
  },
  {
    id: 'sample-08',
    fileName: 'cedar_grove_catering_CGC-1187.txt',
    label: 'Team Conference Catering Receipt',
    vendorDisplay: 'Cedar Grove Catering',
    industry: 'Hospitality',
    currency: 'USD',
    layout: 'receipt',
    category: 'valid',
    expectedNote: 'Event catering receipt with 8% tax matching exactly.',
    preview: {
      headerTitle: 'Cedar Grove Catering',
      headerAddress: '2750 Peachtree Rd NW, Atlanta, GA 30305',
      headerMeta: 'orders@cedargrovecatering.example · Event #E-402',
      billTo: 'Piedmont Research Labs — Q4 Planning Lunch',
      invoiceNumber: 'CGC-1187',
      invoiceDate: '2026-11-21',
      dueDate: '2026-11-21',
      items: [
        { description: 'Executive Sandwich Platter (serves 10)', qty: '3', unitPrice: '$92.00', total: '$276.00' },
        { description: 'Seasonal Harvest Salad Bowl', qty: '3', unitPrice: '$44.00', total: '$132.00' },
        { description: 'Sparkling Water & Citrus Pack', qty: '4', unitPrice: '$19.50', total: '$78.00' },
        { description: 'Setup & Chafing Service', qty: '1', unitPrice: '$65.00', total: '$65.00' },
      ],
      subtotal: '$551.00',
      taxLabel: 'Sales Tax (8.0%)',
      tax: '$44.08',
      grandTotal: '$595.08',
      footerNote: 'Paid upon delivery. Corporate Mastercard #9014.',
    },
    rawText: `CEDAR GROVE CATERING
2750 Peachtree Rd NW, Atlanta, GA 30305
CATERING RECEIPT

Receipt Number: CGC-1187
Date: 2026-11-21
Due Date: 2026-11-21
Currency: USD
Event: Piedmont Research Labs — Q4 Planning Lunch

3 x Executive Sandwich Platter (serves 10) @ $92.00 = $276.00
3 x Seasonal Harvest Salad Bowl @ $44.00 = $132.00
4 x Sparkling Water & Citrus Pack @ $19.50 = $78.00
1 x Setup & Chafing Service @ $65.00 = $65.00

Subtotal: $551.00
Sales Tax (8.0%): $44.08
Grand Total: $595.08`,
  },
  {
    id: 'sample-09',
    fileName: 'maple_leaf_hardware_MLH-55091.txt',
    label: 'Electrical & Lighting Supply (CAD)',
    vendorDisplay: 'Maple Leaf Hardware Ltd.',
    industry: 'Building Materials',
    currency: 'CAD',
    layout: 'ledger',
    category: 'valid',
    expectedNote: 'Canadian CAD invoice with 13% HST verified.',
    preview: {
      headerTitle: 'Maple Leaf Hardware Ltd.',
      headerAddress: '640 King St W, Toronto, ON M5V 1M7, Canada',
      headerMeta: 'HST #81920-4412-RT0001',
      billTo: 'Ontario Studio Renovations, 19 Spadina Ave, Toronto',
      invoiceNumber: 'MLH-55091',
      invoiceDate: '2026-11-25',
      dueDate: '2026-12-25',
      items: [
        { description: 'Commercial LED Panel Light 2x4', qty: '12', unitPrice: 'CA$64.00', total: 'CA$768.00' },
        { description: '14/2 Romex Wiring Roll (75m)', qty: '3', unitPrice: 'CA$118.00', total: 'CA$354.00' },
        { description: 'Heavy-Duty Conduit Clamp Box', qty: '5', unitPrice: 'CA$16.80', total: 'CA$84.00' },
      ],
      subtotal: 'CA$1,206.00',
      taxLabel: 'Ontario HST (13%)',
      tax: 'CA$156.78',
      grandTotal: 'CA$1,362.78',
      footerNote: 'Returns accepted within 30 days in unopened packaging.',
    },
    rawText: `Maple Leaf Hardware Ltd.
640 King St W, Toronto, ON M5V 1M7, Canada
HST #: 81920-4412-RT0001

Invoice #: MLH-55091
Invoice Date: 2026-11-25
Due Date: 2026-12-25
Currency: CAD

Sold To: Ontario Studio Renovations

Items:
Commercial LED Panel Light 2x4 | Qty: 12 | Unit Price: 64.00 | Line Total: 768.00
14/2 Romex Wiring Roll (75m) | Qty: 3 | Unit Price: 118.00 | Line Total: 354.00
Heavy-Duty Conduit Clamp Box | Qty: 5 | Unit Price: 16.80 | Line Total: 84.00

Subtotal: 1,206.00 CAD
HST (13%): 156.78 CAD
Grand Total: 1,362.78 CAD`,
  },
  {
    id: 'sample-10',
    fileName: 'apex_cybersecurity_APX-90241.txt',
    label: 'Annual Security Audit & Licenses',
    vendorDisplay: 'Apex Cybersecurity Corp.',
    industry: 'Information Security',
    currency: 'USD',
    layout: 'minimal',
    category: 'valid',
    expectedNote: 'Enterprise software and audit invoice with 7% tax.',
    preview: {
      headerTitle: 'Apex Cybersecurity Corp.',
      headerAddress: '101 Spear St, Suite 900, San Francisco, CA 94105',
      headerMeta: 'ar@apexcyber.example · Contract #MSA-2026-11',
      billTo: 'Bayview Health Tech, 450 Mission St, San Francisco, CA',
      invoiceNumber: 'APX-90241',
      invoiceDate: '2026-12-01',
      dueDate: '2026-12-31',
      items: [
        { description: 'Annual Web Application Pen Test', qty: '1', unitPrice: '$4,200.00', total: '$4,200.00' },
        { description: 'Endpoint Detection Seats (Annual)', qty: '25', unitPrice: '$48.00', total: '$1,200.00' },
        { description: 'Executive Remediation Briefing', qty: '2', unitPrice: '$250.00', total: '$500.00' },
      ],
      subtotal: '$5,900.00',
      taxLabel: 'Tax (7.0%)',
      tax: '$413.00',
      grandTotal: '$6,313.00',
      footerNote: 'Net 30 terms. Please include invoice number on remittance.',
    },
    rawText: `APEX CYBERSECURITY CORP.
101 Spear St, Suite 900, San Francisco, CA 94105

INVOICE
Invoice Number: APX-90241
Invoice Date: 2026-12-01
Due Date: 2026-12-31
Currency: USD

Bill To: Bayview Health Tech

1. Annual Web Application Pen Test | Qty: 1 | Unit Price: $4,200.00 | Total: $4,200.00
2. Endpoint Detection Seats (Annual) | Qty: 25 | Unit Price: $48.00 | Total: $1,200.00
3. Executive Remediation Briefing | Qty: 2 | Unit Price: $250.00 | Total: $500.00

Subtotal: $5,900.00
Tax (7.0%): $413.00
Grand Total: $6,313.00`,
  },

  // =========================================================================
  // 5 INTENTIONALLY FAULTY SAMPLE INVOICES
  // =========================================================================
  {
    id: 'sample-11',
    fileName: 'redline_auto_RLA-2026-614_ERROR.txt',
    label: 'Line Item Math Error (+$50)',
    vendorDisplay: 'Redline Auto Fleet Repair',
    industry: 'Automotive Service',
    currency: 'USD',
    layout: 'classic',
    category: 'faulty',
    expectedNote: 'Intentional error: Line 2 prints 3 × $145.00 = $485.00 instead of $435.00.',
    preview: {
      headerTitle: 'Redline Auto Fleet Repair',
      headerAddress: '3120 Industrial Pkwy, Columbus, OH 43228',
      headerMeta: 'service@redlinefleet.example · Work Order #WO-819',
      billTo: 'Buckeye Courier Services, 88 E Broad St, Columbus, OH',
      invoiceNumber: 'RLA-2026-614',
      invoiceDate: '2026-11-16',
      dueDate: '2026-12-01',
      items: [
        { description: 'Synthetic Oil & Filter Service', qty: '4', unitPrice: '$85.00', total: '$340.00' },
        { description: 'Ceramic Brake Pad Replacement', qty: '3', unitPrice: '$145.00', total: '$485.00' },
        { description: 'Tire Rotation & Wheel Balance', qty: '4', unitPrice: '$40.00', total: '$160.00' },
      ],
      subtotal: '$985.00',
      taxLabel: 'Sales Tax (8.0%)',
      tax: '$78.80',
      grandTotal: '$1,063.80',
      footerNote: 'Fleet account Net 15. Parts warranty 12 months / 12,000 miles.',
    },
    rawText: `REDLINE AUTO FLEET REPAIR
3120 Industrial Pkwy, Columbus, OH 43228

INVOICE
Invoice Number: RLA-2026-614
Invoice Date: 2026-11-16
Due Date: 2026-12-01
Currency: USD

Bill To: Buckeye Courier Services

Description                       Qty    Unit Price    Line Total
Synthetic Oil & Filter Service     4       $85.00       $340.00
Ceramic Brake Pad Replacement      3      $145.00       $485.00
Tire Rotation & Wheel Balance      4       $40.00       $160.00

Subtotal: $985.00
Sales Tax (8.0%): $78.80
Grand Total: $1,063.80`,
  },
  {
    id: 'sample-12',
    fileName: 'metro_print_MPP-34082_ERROR.txt',
    label: 'Grand Total Mismatch (+$90)',
    vendorDisplay: 'Metro Print & Packaging',
    industry: 'Commercial Printing',
    currency: 'USD',
    layout: 'modern',
    category: 'faulty',
    expectedNote: 'Intentional error: Subtotal $1,240.00 + Tax $99.20 = $1,339.20, printed as $1,429.20.',
    preview: {
      headerTitle: 'Metro Print & Packaging',
      headerAddress: '742 W Fulton Market, Chicago, IL 60661',
      headerMeta: 'billing@metroprint.example · Job #JP-551',
      billTo: 'Lakefront Trade Expo, 2301 S King Dr, Chicago, IL',
      invoiceNumber: 'MPP-34082',
      invoiceDate: '2026-11-19',
      dueDate: '2026-12-04',
      items: [
        { description: 'Matte Brochures Tri-Fold (1,000 ct)', qty: '4', unitPrice: '$195.00', total: '$780.00' },
        { description: 'Die-Cut Shipping Boxes (12x10x6)', qty: '200', unitPrice: '$1.85', total: '$370.00' },
        { description: 'Gloss Vinyl Logo Stickers (500 ct)', qty: '2', unitPrice: '$45.00', total: '$90.00' },
      ],
      subtotal: '$1,240.00',
      taxLabel: 'Sales Tax (8.0%)',
      tax: '$99.20',
      grandTotal: '$1,429.20',
      footerNote: 'Please remit payment within 15 days of receipt.',
    },
    rawText: `Metro Print & Packaging
742 W Fulton Market, Chicago, IL 60661

INVOICE
Invoice No: MPP-34082
Invoice Date: 2026-11-19
Due Date: 2026-12-04
Currency: USD

Bill To: Lakefront Trade Expo

Line Items:
1. Matte Brochures Tri-Fold (1,000 ct) | Qty: 4 | Unit Price: $195.00 | Line Total: $780.00
2. Die-Cut Shipping Boxes (12x10x6) | Qty: 200 | Unit Price: $1.85 | Line Total: $370.00
3. Gloss Vinyl Logo Stickers (500 ct) | Qty: 2 | Unit Price: $45.00 | Line Total: $90.00

Subtotal: $1,240.00
Sales Tax (8.0%): $99.20
Grand Total: $1,429.20`,
  },
  {
    id: 'sample-13',
    fileName: 'horizon_medical_NO-INV-NUM_ERROR.txt',
    label: 'Missing Invoice Number',
    vendorDisplay: 'Horizon Medical Labs',
    industry: 'Healthcare Diagnostics',
    currency: 'USD',
    layout: 'ledger',
    category: 'faulty',
    expectedNote: 'Intentional error: Invoice number is completely absent from the document.',
    preview: {
      headerTitle: 'Horizon Medical Labs',
      headerAddress: '1950 Medical District Dr, Dallas, TX 75235',
      headerMeta: 'CLIA #45D0918273 · billing@horizonlabs.example',
      billTo: 'Oak Lawn Family Clinic, 3800 Lemmon Ave, Dallas, TX',
      invoiceNumber: null,
      invoiceDate: '2026-11-22',
      dueDate: '2026-12-22',
      items: [
        { description: 'Comprehensive Metabolic Panel', qty: '8', unitPrice: '$62.00', total: '$496.00' },
        { description: 'Biohazard Sample Courier Pickup', qty: '4', unitPrice: '$35.00', total: '$140.00' },
        { description: 'Lab Specimen Collection Kits', qty: '10', unitPrice: '$14.50', total: '$145.00' },
      ],
      subtotal: '$781.00',
      taxLabel: 'Medical Exempt Tax (0%)',
      tax: '$0.00',
      grandTotal: '$781.00',
      footerNote: 'Diagnostic services are exempt from state sales tax.',
    },
    rawText: `HORIZON MEDICAL LABS
1950 Medical District Dr, Dallas, TX 75235
CLIA #45D0918273

STATEMENT / INVOICE
Invoice Date: 2026-11-22
Due Date: 2026-12-22
Currency: USD

Bill To: Oak Lawn Family Clinic

Items:
- Comprehensive Metabolic Panel | Qty: 8 | Unit Price: $62.00 | Total: $496.00
- Biohazard Sample Courier Pickup | Qty: 4 | Unit Price: $35.00 | Total: $140.00
- Lab Specimen Collection Kits | Qty: 10 | Unit Price: $14.50 | Total: $145.00

Subtotal: $781.00
Tax: $0.00
Grand Total: $781.00`,
  },
  {
    id: 'sample-14',
    fileName: 'pinecrest_it_PIT-2026-208_BAD-DATE.txt',
    label: 'Invalid Calendar Date (2026-02-30)',
    vendorDisplay: 'Pinecrest IT Consulting',
    industry: 'IT Services',
    currency: 'USD',
    layout: 'minimal',
    category: 'faulty',
    expectedNote: 'Intentional error: Invoice date is printed as 2026-02-30 (invalid calendar date).',
    preview: {
      headerTitle: 'Pinecrest IT Consulting',
      headerAddress: '4100 Summit Park Dr, Raleigh, NC 27612',
      headerMeta: 'invoices@pinecrestit.example',
      billTo: 'Triangle BioSystems, 600 Park Offices Dr, Durham, NC',
      invoiceNumber: 'PIT-2026-208',
      invoiceDate: '2026-02-30',
      dueDate: '2026-03-30',
      items: [
        { description: 'Network Firewall Migration (hours)', qty: '10', unitPrice: '$165.00', total: '$1,650.00' },
        { description: 'Wi-Fi 7 Access Point Hardware', qty: '3', unitPrice: '$290.00', total: '$870.00' },
        { description: 'On-Site Patch Cable Testing', qty: '1', unitPrice: '$220.00', total: '$220.00' },
      ],
      subtotal: '$2,740.00',
      taxLabel: 'Sales Tax (6.0%)',
      tax: '$164.40',
      grandTotal: '$2,904.40',
      footerNote: 'Net 30 terms. Hardware serial logs attached separately.',
    },
    rawText: `Pinecrest IT Consulting
4100 Summit Park Dr, Raleigh, NC 27612
invoices@pinecrestit.example

INVOICE
Invoice Number: PIT-2026-208
Invoice Date: 2026-02-30
Due Date: 2026-03-30
Currency: USD

Bill To: Triangle BioSystems

Line Items:
1. Network Firewall Migration (hours) | Qty: 10 | Unit Price: $165.00 | Line Total: $1,650.00
2. Wi-Fi 7 Access Point Hardware | Qty: 3 | Unit Price: $290.00 | Line Total: $870.00
3. On-Site Patch Cable Testing | Qty: 1 | Unit Price: $220.00 | Line Total: $220.00

Subtotal: $2,740.00
Sales Tax (6.0%): $164.40
Grand Total: $2,904.40`,
  },
  {
    id: 'sample-15',
    fileName: 'unnamed_receipt_QME-77105_ERROR.txt',
    label: 'Missing Vendor & Subtotal Mismatch',
    vendorDisplay: 'Unnamed Vendor (Receipt #QME-77105)',
    industry: 'General Retail',
    currency: 'USD',
    layout: 'receipt',
    category: 'faulty',
    expectedNote: 'Intentional errors: Vendor name missing; line items sum to $153.00, subtotal prints $173.00.',
    preview: {
      headerTitle: null,
      headerAddress: '1420 Commerce Ave, Austin, TX 78701',
      headerMeta: 'Register #04 · Cashier: M. Diaz',
      billTo: 'Counter Sale',
      invoiceNumber: 'QME-77105',
      invoiceDate: '2026-12-03',
      dueDate: null,
      items: [
        { description: 'Bottled Spring Water (24-pk)', qty: '5', unitPrice: '$9.00', total: '$45.00' },
        { description: 'Paper Towels Industrial Roll', qty: '6', unitPrice: '$12.50', total: '$75.00' },
        { description: 'Disinfectant Spray Bottles', qty: '4', unitPrice: '$8.25', total: '$33.00' },
      ],
      subtotal: '$173.00',
      taxLabel: 'Sales Tax (8.25%)',
      tax: '$12.62',
      grandTotal: '$185.62',
      footerNote: 'Top logo faded / unreadable on scanned receipt.',
    },
    rawText: `*** RECEIPT ***
[Top vendor header torn off / missing]
1420 Commerce Ave, Austin, TX 78701
Register #04

Receipt Number: QME-77105
Date: 2026-12-03
Currency: USD

5 x Bottled Spring Water (24-pk) @ $9.00 = $45.00
6 x Paper Towels Industrial Roll @ $12.50 = $75.00
4 x Disinfectant Spray Bottles @ $8.25 = $33.00

SUBTOTAL: $173.00
SALES TAX: $12.62
GRAND TOTAL: $185.62`,
  },
];

export function getSampleInvoiceById(id: string | undefined): SampleInvoice | undefined {
  if (!id) return undefined;
  return SAMPLE_INVOICES.find((sample) => sample.id === id);
}
