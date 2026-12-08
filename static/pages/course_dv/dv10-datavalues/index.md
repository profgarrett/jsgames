# Understand Data Values

You have to understand data before creating a chart. Many errors occur because an analyst does not understand the data being used. Most of these errors are silent, meaning that the computer will not tell you when you make a mistake. It will happily average a ZIP Code, or treat `M` and `Male` as two different groups.

This module focuses on individual fields and the values stored in them. The next module (dv20) steps back to look at the structure of a table as a whole.

**Outcomes**

After completing this module, you should be able to:

* Identify a field's storage type
* Explain why some numbers (such as ZIP Codes) must be stored as text
* Classify a field as categorical, discrete, or continuous
* Classify a field by measurement scale (nominal, ordinal, interval, ratio)
* Recognize inconsistent coding, and explain the purpose of a data dictionary
* Identify missing, invalid, and outlier values, and explain why each requires investigation rather than automatic removal

**Links**

- [Slides](/static/pages/slides.html?course=course_dv&module=dv10-datavalues)
- [Sample datafile](dv10_data_samples.xlsx)
- [Example of car colors](https://www.visualcapitalist.com/americas-most-popular-car-colors-1996-vs-2025/)


## Further reading

* [Socviz.co Chapter 1](https://socviz.co/lookatdata.html)
* [Fundamentals of Data Visualization](https://clauswilke.com/dataviz/)



## Understand a Field

A *field* is a single column in a table, such as `Customer Name` or `Revenue`. Each field should hold one kind of information about every row. Before using a field, ask:

1. How is it stored?
2. What kind of value is it?
3. What do its values mean?

### Storage Type

A field's *storage type* describes how software stores the value. Common storage types are shown in the table below.

| Field           | Value      | Storage Type |
| --------------- | ---------- | ------------ |
| Customer ID     | 10245      | Integer      |
| Customer Name   | Bob Jones  | String       |
| Sale Count      | 12         | Integer      |
| Revenue         | 1250.75    | Decimal      |
| Order Date      | 2026-07-29 | Date         |
| Active Customer | True       | Boolean      |

Some numbers have leading zeros. For example, ZIP Codes for Connecticut, Massachusetts, Maine, New Hampshire, and New Jersey all start with a 0. Even though these look like numbers, they need to be stored as text to preserve the leading zero. If the ZIP Code `07102` (Newark, NJ) is stored as an integer, it becomes `7102`.

A useful rule: if you will never do arithmetic on a value, it is a label, and it should usually be stored as text. ZIP Codes, phone numbers, customer IDs, and county codes all fall into this group.

Other common storage problems include:

* **Numbers stored as text.** Values exported with currency symbols or commas, such as `$1,250.75`, are often read as text. They look like numbers, but they will not sum until they are converted.
* **One bad value changes the whole column.** If a numeric column contains a single `N/A` or `see note`, some software will store every value in that column as text.
* **Dates stored as text.** Text dates sort alphabetically rather than in time order. A value such as `07/08/2026` could mean July 8 or August 7, depending on the country.

### Categorical, Discrete, and Continuous

Every field holds one of three broad kinds of values.

*Categorical* values place an observation into a group. They can be text or numbers. When numbers are used as labels, the field is still categorical. Examples include:

* State: `WV`, `PA`, `OH`
* Product category: `Hardware`, `Software`, `Services`
* Customer segment: `1`, `2`, `3`
* Active customer: `Yes` or `No`
* ZIP Code or Customer ID

*Discrete* values are counts. They are whole numbers, and there are no possible values between them. You can have 2 or 3 orders, but not 2.5 orders. Examples include:

* Number of items in an order
* Number of employees in a department
* Number of website visits

*Continuous* values are measurements. They can take any value within a range, and their precision depends on how they were measured. Examples include:

* Revenue: `$23,287.41`
* Product weight: `87.2345` lbs
* Delivery time: `3.6` days
* Temperature: `71.2`°F

Money is technically counted in cents, but analysts usually treat it as continuous because it has so many possible values.

A quick test is to ask what the value *is*:

| If the value is a... | The field is... | Example         |
| -------------------- | --------------- | --------------- |
| Label or group       | Categorical     | Department      |
| Count                | Discrete        | Items purchased |
| Measurement          | Continuous      | Revenue         |


### Measurement Scale

A field's *measurement scale* determines which comparisons and calculations are meaningful. It adds detail to the categorical, discrete, and continuous kinds.

- *Nominal* values identify categories with no inherent order. Examples include: department, customer ID, or state.
- *Ordinal* values are categories with a meaningful order, but the distance between categories may not be equal. Examples include: low, medium, and high risk, or 1-5 star ratings.
- *Interval* values have equal distances between values but no meaningful zero point. Temperature measured in degrees Fahrenheit or Celsius is a common example. The difference between 50°F and 60°F is meaningful, but 60°F is not twice as hot as 30°F.
- *Ratio* values have equal intervals and a meaningful zero point. Examples include: revenue or distance. A value of $200 in revenue is meaningfully twice a value of $100.

| Scale    | Ordered? | Equal gaps? | True zero? | Example         |
| -------- | -------- | ----------- | ---------- | --------------- |
| Nominal  | No       | No          | No         | State, department |
| Ordinal  | Yes      | No          | No         | Low/Medium/High |
| Interval | Yes      | Yes         | No         | Temperature °F  |
| Ratio    | Yes      | Yes         | Yes        | Revenue, weight |

The two ways of describing a field fit together:

| Kind of value | Possible scales     | Examples |
| ------------- | ------------------- | -------- |
| Categorical   | Nominal or ordinal  | State (nominal), risk level (ordinal) |
| Discrete      | Almost always ratio | Items purchased (zero means none) |
| Continuous    | Interval or ratio   | Temperature in °F (interval), revenue (ratio) |


### Coding

Coding describes how categories or conditions are represented. The same value might be recorded in several ways:

* `Male`, `M`, and `male`.
* `West Virginia`, `WV`, and `W.Va.`
* `Yes`, `Y`, `1`, and `True`.
* `Not Available`, `N/A`, and `Unknown`.

These values may refer to the same category, but software may treat them as different groups. A bar chart of this field would show several bars where there should be one.

The easiest way to find coding problems is to list every distinct value in a field, along with how often it appears.

### Data Dictionary

A *data dictionary* or *codebook* explains what each field and coded value means. A good data dictionary lists, for each field:

* A description of what the field contains
* Its storage type and units (for example, US dollars or pounds)
* The allowed values, and what each code means
* How missing values are recorded

| Field   | Description                             | Type    | Allowed values |
| ------- | --------------------------------------- | ------- | -------------- |
| status  | Current account status                  | Integer | 1 = active, 0 = closed, 9 = under review |
| revenue | Order revenue in US dollars, before tax | Decimal | 0 or greater |
| region  | Sales region                            | Text    | `N`, `S`, `E`, `W`; blank = not yet assigned |

Without a data dictionary, you are guessing what values mean. Guessing is how silent errors start.



## Check Values for Problems

After you understand each field, inspect its values for problems. Three common problems are missing, invalid, and outlier values.

### Missing Values

A missing value indicates that a value is not available in a field. They may appear as:

* `NULL`
* `NaN`
* An empty cell
* An empty string such as `""`
* `"N/A"`
* `"Unknown"`
* A placeholder such as `-999`

Missing values can have different meanings:

* The value was not collected.
* The value is unknown.
* The field does not apply to the observation.
* The value has not yet been entered.
* The value was lost during system processing.
* The value was suppressed for privacy.
* A respondent declined to answer.

Before removing or replacing missing values, determine why they are missing. A placeholder such as `-999` is especially dangerous, because software will treat it as a real number. Averaging an `Age` field that contains `-999` will drag the mean far below any real age.

### Invalid Values

An invalid value violates a known business or logical rule. Some rules apply to a single field, while others compare two fields in the same row.

Examples include:

* An employee age of `150`.
* A negative quantity sold (unless the data dictionary says negative quantities are returns).
* A shipment date before the order date.
* A state abbreviation not included in the list of valid states.
* A percentage greater than 100 when values should range from 0 to 100.

You can only find invalid values if you know the rules. Rules usually come from the data dictionary, or from people who understand the business process.

### Outlier Values

An outlier is an observation that differs substantially from most other observations.

Examples include:

* A customer purchase of $1,000,000 when most purchases are under $500.
* A delivery requiring 30 days when most deliveries require three days.
* An employee working 120 hours in one week.
* An unusually large refund.

An outlier may represent:

* A data-entry error.
* A measurement error.
* A valid but unusual event.
* Fraud.
* A new customer segment.
* A seasonal spike.
* A business process failure.
* A combination of observations from different populations.

Outliers should not be removed automatically. In business analytics, unusual observations may be the most important records in the dataset.

Common methods for identifying outliers include:

* Sorting values.
* Examining minimum and maximum values.
* Using histograms.
* Using box plots.
* Calculating the interquartile range.
* Comparing values with domain-specific limits.
* Comparing observations within relevant groups.

For example, a $100,000 sale may be unusual for a retail customer but normal for a wholesale customer.



## Example Business Data Review

Consider the following order data. Each row is one order.

| Order | Store ZIP | Segment | State      | Qty |   Revenue | Status |
| ----- | --------- | ------- | ---------- | --: | --------: | ------ |
| 5001  | 07102     | 2       | NJ         |   3 |     44.85 | Paid   |
| 5002  | 7102      | 2       | New Jersey |   1 |     14.95 | paid   |
| 5003  | 02139     | 3       | MA         |  -1 |    -14.95 | Paid   |
| 5004  | 02139     | 1       | MA         |   2 |    $29.90 |        |
| 5005  | 02139     | 1       | MA         |   2 | 29,900.00 | Paid   |

Potential problems include:

* Store ZIP `7102` lost its leading zero. It is the same store as `07102`, but software will treat it as a different value.
* `NJ` and `New Jersey` use inconsistent coding, as do `Paid` and `paid`.
* `Segment` is categorical even though it holds numbers. Summing or averaging it is meaningless.
* `Order` is also categorical. It can be counted, but never summed.
* A quantity of `-1` may be invalid, or it may represent a return. The data dictionary should say which.
* `$29.90` includes a dollar sign, so the whole `Revenue` column may be read as text.
* The blank status for order `5004` is a missing value that requires investigation.
* Revenue of `29,900.00` for two items is an outlier, since other items sell for about $15 each. It may be a data-entry error or a legitimate bulk order. Investigate before removing it.



## Apply It: Distressed Communities Data

The [sample datafile](dv10_data_samples.xlsx) contains data from the Economic Innovation Group's Distressed Communities Index (DCI). The `dci_counties` sheet has one row for each of 3,136 US counties, and the `dci_codebook` sheet describes the data. Open the file and answer the following questions.

1. What storage type should `County ID` and `StateFIP` use? Why?
2. Classify each field as categorical, discrete, or continuous. Then give its measurement scale.
3. `MSA` (metropolitan statistical area) is blank for 1,951 counties. What does a blank mean here? Is it an error?
4. The codebook describes five quintiles: prosperous, comfortable, mid-tier, at risk, and distressed. The data stores `Quintile 1` through `Quintile 5`. Which number matches which label? How can you tell?
5. `Total Population` ranges from 540 (Arthur County, Nebraska) to 9,848,406 (Los Angeles County, California). Are these values outliers? Should they be removed?


## Key Terms

- **Field**: A single column in a table, holding one kind of information about each row.
- **Storage type**: How software stores a value, such as integer, decimal, string, date, or boolean.
- **Categorical**: A value that places an observation into a group, such as state or department. It may be text or a number used as a label.
- **Discrete**: A value that is a count, such as the number of items in an order. Discrete values are whole numbers with no possible values between them.
- **Continuous**: A value that is a measurement and can take any value within a range, such as revenue, weight, or delivery time.
- **Measurement scale**: A classification (nominal, ordinal, interval, or ratio) that determines which comparisons and calculations are meaningful.
- **Nominal**: Categories with no inherent order, such as department or state.
- **Ordinal**: Categories with a meaningful order but unequal or unknown distances between them, such as low/medium/high risk.
- **Interval**: Values with equal distances but no meaningful zero, such as temperature in Fahrenheit.
- **Ratio**: Values with equal distances and a meaningful zero, such as revenue or distance.
- **Coding**: How categories or conditions are represented in the data, such as `Male`, `M`, and `male` for the same category.
- **Data dictionary (codebook)**: Documentation explaining what each field and coded value means.
- **Missing value**: A value not available in a field, shown as `NULL`, `NaN`, an empty cell, or a placeholder such as `-999`.
- **Invalid value**: A value that violates a known business or logical rule, such as a shipment date before the order date.
- **Outlier**: An observation that differs substantially from most others. It may be an error, or the most important record in the dataset.


## Practice Questions

1. Why are data errors described as "silent"? {dv10-datavalues-q001}
   - The software will not warn you when you make a mistake
   - The errors are hidden in fields you cannot open
   - The errors only appear after the chart is published
   - The errors are too small to change any results

1. A field's *storage type* describes: {dv10-datavalues-q002}
   - How the software stores the value
   - Which comparisons and calculations are meaningful
   - How many rows the table contains
   - What each coded value means

1. Why should a ZIP Code be stored as text rather than a number? {dv10-datavalues-q003}
   - To preserve leading zeros
   - To allow it to be summed
   - To make it sort numerically
   - To make it a continuous value

1. A `Revenue` column contains values such as `$1,250.75`. What is the most likely problem? {dv10-datavalues-q004}
   - The values may be stored as text, and will not sum until converted
   - The values are categorical
   - The values are on an interval scale
   - The values are outliers

1. Which field is categorical? {dv10-datavalues-q005}
   - Customer ID
   - Revenue
   - Number of orders
   - Delivery time

1. Which field is discrete? {dv10-datavalues-q006}
   - Number of items in an order
   - Product weight
   - Delivery time in hours
   - Product category

1. Which field is continuous? {dv10-datavalues-q007}
   - Delivery time in hours
   - Number of employees
   - Department
   - Customer segment

1. A customer segment field stores the values `1`, `2`, and `3`. How should it be classified? {dv10-datavalues-q008}
   - Categorical, because the numbers are labels
   - Discrete, because the values are whole numbers
   - Continuous, because the values are numbers
   - Discrete, because there are only three values

1. Which field is measured on a nominal scale? {dv10-datavalues-q009}
   - State
   - Revenue
   - Temperature in Celsius
   - A 1-5 star rating

1. A 1-5 satisfaction rating is best described as: {dv10-datavalues-q010}
   - Ordinal
   - Nominal
   - Interval
   - Ratio

1. Temperature in Fahrenheit is an interval variable because: {dv10-datavalues-q011}
   - Distances between values are equal, but there is no meaningful zero
   - Both the distances and the zero point are meaningful
   - The categories have an order but unequal distances
   - The values have no inherent order

1. Which statement is true of a ratio variable? {dv10-datavalues-q012}
   - $200 in revenue is meaningfully twice $100
   - 60°F is twice as hot as 30°F
   - A 4-star rating is twice as good as a 2-star rating
   - Customer ID 200 is twice customer ID 100

1. `Male`, `M`, and `male` appearing in the same field is a problem of: {dv10-datavalues-q013}
   - Coding
   - Storage type
   - Measurement scale
   - Aggregation

1. A document explaining what fields and coded values mean is a: {dv10-datavalues-q014}
   - Data dictionary or codebook
   - Storage type
   - Measurement scale
   - Data provenance report

1. Which is *not* a common representation of a missing value? {dv10-datavalues-q015}
   - `0.00`
   - `NULL`
   - `"N/A"`
   - `-999`

1. Before removing or replacing missing values, an analyst should: {dv10-datavalues-q016}
   - Determine why they are missing
   - Replace them with the column mean
   - Delete the affected rows
   - Convert them to zero

1. An employee age of `150` is best described as: {dv10-datavalues-q017}
   - An invalid value
   - A missing value
   - A coding problem
   - A categorical value

1. A shipment date that comes before the order date is: {dv10-datavalues-q018}
   - An invalid value, because it breaks a logical rule between two fields
   - A missing value
   - An outlier
   - A coding problem

1. Why should outliers not be removed automatically? {dv10-datavalues-q019}
   - Unusual observations may be the most important records in the dataset
   - Removing them requires a data dictionary
   - Outliers are always caused by data-entry errors
   - Most software cannot detect them

1. Which is *not* a common method for identifying outliers? {dv10-datavalues-q020}
   - Checking for leading zeros
   - Examining minimum and maximum values
   - Using a box plot
   - Calculating the interquartile range

1. A $100,000 sale is unusual for a retail customer but normal for a wholesale customer. This shows that outliers should be identified: {dv10-datavalues-q021}
   - By comparing observations within relevant groups
   - Using only the overall minimum and maximum
   - By checking the storage type
   - By sorting the values alphabetically
