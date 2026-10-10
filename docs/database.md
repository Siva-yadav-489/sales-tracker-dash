# Database Design

## Entity Relationship

Customer
└── CustomerSubscription
└── Delivery
└── CustomerInvoiceItem
└── CustomerInvoice

Supplier
└── SupplierSubscription
└── Purchase
└── SupplierInvoiceItem
└── SupplierInvoice

## customers

id
name
email?
phone
address
status
createdAt
updatedAt

## suppliers

id
name
email?
phone
address
status
createdAt
updatedAt

## customer_subscriptions

id
customerId
startDate
endDate?
costPerLitre
defaultQuantity
createdAt
updatedAt

## supplier_subscriptions

id
supplierId
startDate
endDate?
costPerLitre
defaultQuantity
createdAt
updatedAt

## deliveries

id
customerId
subscriptionId
deliveryDate
quantity
unitPrice
status
createdAt
updatedAt

Unique:
customerId + deliveryDate

## purchases

id
supplierId
subscriptionId
purchaseDate
quantity
unitPrice
status
createdAt
updatedAt

Unique:
supplierId + purchaseDate

## customer_invoices

id
customerId
billingPeriodStart
billingPeriodEnd
servicePeriodStart
servicePeriodEnd
billableDays
amount
isProrated
status
dueDate
paidAt
createdAt
updatedAt

Unique:
customerId + billingPeriodStart + billingPeriodEnd

## customer_invoice_items

id
invoiceId
deliveryId
serviceDate
quantity
unitPrice
amount

## supplier_invoices

id
supplierId
billingPeriodStart
billingPeriodEnd
servicePeriodStart
servicePeriodEnd
billableDays
amount
isProrated
status
dueDate
paidAt
createdAt
updatedAt

Unique:
supplierId + billingPeriodStart + billingPeriodEnd

## supplier_invoice_items

id
invoiceId
purchaseId
serviceDate
quantity
unitPrice
amount
