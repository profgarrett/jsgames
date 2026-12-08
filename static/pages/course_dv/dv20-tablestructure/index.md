# Understand Table Structure

The previous module (dv10) examined individual fields and the values stored in them. This module steps back to look at a single table as a whole: what each row represents, what identifies each row, and how the rows are organized. The next module (dv21) covers what happens when you summarize rows and combine tables.

Like value problems, structure problems are usually silent. Software will happily add a state total to the counties it summarizes, or count a customer's twelve purchases as twelve customers, without any warning.

**Outcomes**

After completing this module, you should be able to:

* Identify a table's unit of observation
* Define primary and composite keys, and use a key to check for duplicate records
* Distinguish cross-sectional, longitudinal, and transaction data, and explain why a row count may not equal an entity count
* Distinguish detail data from roll-up data, and explain why summing roll-up rows double-counts
* Distinguish wide from long data, and explain why long data is usually better for visualization
* Identify duplicate records relative to a table's unit of observation
* Review a business dataset and list its table-level problems


**Links**

- [Slides](/static/pages/slides.html?course=course_dv&module=dv20-tablestructure)
- [Sample datafile](dv20_data_samples.xlsx)


## Further reading

* [Tidy Data, by Hadley Wickham](https://www.jstatsoft.org/article/view/v059i10)



## Unit of Observation

The *unit of observation* is what one row of a table represents. It is also called the table's *grain*. Before analyzing any table, you should be able to finish this sentence: "Each row is one ____."

| Table                  | Each row is one...             |
| ---------------------- | ------------------------------ |
| Customer list          | Customer                       |
| Orders                 | Order                          |
| Order line items       | Product on one order           |
| Monthly store sales    | Store in one month             |
| Sensor readings        | Sensor at one point in time    |

The unit of observation tells you:

* What a count of rows actually counts.
* Which fields should be unique.
* What counts as a duplicate.
* Which aggregations will give a correct answer (see dv21).

To find the unit of observation, read the data dictionary, look for a key (see below), and check whether any combination of fields repeats. If a table seems to have more than one unit of observation, such as rows for individual counties mixed with a row for the whole state, treat it as a warning sign.



## Keys

A *key* distinguishes one entity or record from another. Keys can be numbers or text, but they are always categorical values: you count them, and you never add them. Examples include:

* Customer ID.
* Product code.
* Transaction number.

### Primary Key

A *primary key* uniquely identifies a row within its own table. No two rows may share the same primary key value, and the value may not be missing.

| OrderID (PK) | CustomerID | Amount |
| ------------ | ---------- | -----: |
| 1001         | C204       | 125.00 |
| 1002         | C318       |  80.00 |

### Composite Key

Sometimes no single field is unique. A *composite key* combines two or more fields to identify a row. In the table below, each store appears more than once, and each date appears more than once, but each combination of store and date appears only once.

| StoreNum | Date       | Sales |
| -------- | ---------- | ----: |
| 14       | 2026-07-01 |  2100 |
| 14       | 2026-07-02 |  1875 |
| 22       | 2026-07-01 |  3050 |

`StoreNum` + `Date` is the composite key. It also describes the unit of observation: each row is one store on one day.

## How Often Does an Entity Appear?

An *entity* is the person, place, or thing being described, such as a student, customer, or store. Tables differ in how many times each entity can appear.

### Cross-Sectional Data

*Cross-sectional data* contains observations from multiple entities at a single point in time (or period). Each entity appears once. A simple example would be a query pulling average GPA for students.

| Student | Average GPA | Class Level |
| ------- | ----------- | ----------- |
| Bob     | 4.0         | Senior      |
| Sarah   | 3.5         | Junior      |
| Tim     | 2.5         | Freshman    |

### Longitudinal Data

*Longitudinal data* contains repeated observations of the same entities over time. This means that an item or person can show up multiple times.

| Student | Average GPA | Class Level |
| ------- | ----------- | ----------- |
| Bob     | 4.0         | Senior      |
| Bob     | 3.0         | Junior      |
| Sarah   | 3.5         | Junior      |
| Sarah   | 3.0         | Sophomore   |
| Tim     | 2.5         | Freshman    |

### Transaction Data

*Transaction data* records individual business events. Each entity may show up many times. In the table below, customer `C204` appears twice because they made two purchases. That is expected, not an error.

| Transaction ID | Customer ID | Date       | Amount |
| -------------- | ----------- | ---------- | -----: |
| T1001          | C204        | 2026-07-01 | 125.00 |
| T1002          | C318        | 2026-07-01 |  80.00 |
| T1003          | C204        | 2026-07-03 | 210.00 |

### Rows Are Not Entities

In longitudinal and transaction data, counting rows counts observations or events, not entities. The longitudinal table above has five rows, but only three students. The transaction table has three rows, but only two customers. To count entities, use a *distinct count* (the number of different values) of the entity's key.



## Detail and Roll-Up Data

*Detail data* contains one row per unit of observation. *Roll-up data* combines detail records and summary records in the same table. The example below shows each city's monthly sales, followed by a total for that city.

| Location      | Month    | Sales |
| ------------- | -------- | ----: |
| New York City | January  |  1000 |
| New York City | February |  1200 |
| New York City | Total    |  2200 |
| Los Angeles   | January  |   800 |
| Los Angeles   | February |   900 |
| Los Angeles   | Total    |  1700 |

The true total is 3,900. If an analyst sums every row, the result is 7,800, because every sale is counted twice.

Roll-up data is very common in government datasets. Summary rows may be identified using:

* Labels such as `Total`, `Subtotal`, or `All`.
* Geographic aggregation codes, such as a state or national row mixed in with county rows.
* Classification-level fields, such as an industry row mixed in with its sub-industries.
* Blank key values.
* Flags supplied by the data source.

Before analysis, filter out the summary rows, or move them to a separate table.

### Non-Data Rows

Downloaded files often include rows that are not data at all: a title, a source note or URL, blank spacer rows, or footnotes at the bottom. If these rows sit above the column headers, software may read the title as the header. Remove them so that the first row holds the column names and every row after it is one observation.



## Wide and Long Data

In *wide data*, values from one variable are spread across multiple columns. In the table below, the variable "subject" is stored in the column headers. Wide data is often convenient for human-readable reports and some statistical procedures. However, it makes visualization more difficult.

| Student | Math | English | History |
| ------- | ---: | ------: | ------: |
| Alice   |   95 |      88 |      92 |
| Bob     |   87 |      91 |      85 |

In *long data*, the values of a category are stored in one column and the corresponding measurements are stored in another column.

| Student | Subject | Score |
| ------- | ------- | ----: |
| Alice   | Math    |    95 |
| Alice   | English |    88 |
| Alice   | History |    92 |
| Bob     | Math    |    87 |
| Bob     | English |    91 |
| Bob     | History |    85 |

Long data is usually better for visualization:

* Each column holds exactly one variable, so `Subject` can be placed on an axis or used for color.
* Adding a new subject adds rows, not columns. Charts and formulas keep working.
* Filtering and grouping by subject is straightforward.

A common sign of wide data is column headers that are themselves values, such as years (`2022`, `2023`, `2024`), months, or product names. Most data tools can reshape wide data into long data. This operation is often called *unpivoting*.



## Duplicate Records

A duplicate occurs when the same observation appears more than once.

Duplicates can cause:

* Revenue to be overstated.
* Customers to be counted more than once.
* Inventory quantities to be inflated.
* Survey results to give excessive weight to some respondents.
* Statistical models to overemphasize repeated observations.

Not every repeated value is a duplicate. A customer ID should appear multiple times in a transaction dataset when the customer makes multiple purchases. A true duplicate must be evaluated relative to the dataset's unit of observation: it is two rows with the same primary key.

Duplicates come in two forms:

| Invoice | Customer | Amount |
| ------- | -------- | -----: |
| 1002    | C102     | 125.00 |
| 1002    | C102     | 125.00 |
| 1007    | C215     |  90.00 |
| 1007    | C215     | 190.00 |

* An *exact duplicate* repeats every field, such as invoice `1002`. It is usually a double entry or a double load, and one copy can be removed after confirming.
* A *conflicting duplicate* shares a key but has different values, such as invoice `1007`. You cannot simply delete one copy, because you do not know which is correct. It requires investigation.



## Example Business Data Review

Consider the following data:

| Invoice | Customer | State         | Quantity | Revenue | Status |
| ------- | -------- | ------------- | -------: | ------: | ------ |
| 1001    | C101     | WV            |        2 |  200.00 | Paid   |
| 1002    | C102     | West Virginia |        1 |  125.00 | paid   |
| 1002    | C102     | West Virginia |        1 |  125.00 | paid   |
| 1003    | C103     | PA            |       -2 |  250.00 | NULL   |
| Total   |          |               |        2 |  700.00 |        |

Table-level problems include:

* The unit of observation appears to be one invoice, so `Invoice` should be the primary key. Invoice `1002` appears twice with identical values, so it is likely an exact duplicate.
* The `Total` row is a roll-up record. Summing all revenue values would double-count, giving 1,400 rather than 700.
* The `Total` row forces the text value `Total` into the `Invoice` key field.
* The `Total` row also includes the duplicate, so even the summary is wrong.

Value-level problems (from dv10) include:

* `WV` and `West Virginia` use inconsistent coding, as do `Paid` and `paid`.
* A quantity of `-2` may be invalid or may represent a return.
* The missing status for invoice `1003` requires investigation.



## Apply It: State Income Data

The [sample datafile](dv20_data_samples.xlsx) includes two sheets. `State Income` contains real median household income by state from the Federal Reserve Bank of St. Louis (FRED). `dci_counties` contains one row per US county, from the Distressed Communities Index used in dv10. Open the file and answer the following questions.

1. What is the unit of observation of each sheet? What is each sheet's primary key?
2. Which rows in `State Income` should be removed or set aside before analysis? Why?
3. `State Income` has 52 rows of data. Why not 50?
4. Is `State Income` wide or long? Sketch the first few rows of the other layout.


## Key Terms

- **Unit of observation (grain)**: What a single row of a table represents, such as one customer, one order, or one store in one month.
- **Entity**: The person, place, or thing a table describes, such as a student, customer, or store.
- **Key**: A field, or combination of fields, that distinguishes one record from another.
- **Primary key**: A key that uniquely identifies a row within its own table.
- **Composite key**: A key made from two or more fields combined.
- **Cross-sectional data**: Observations from multiple entities at a single point in time, with each entity appearing once.
- **Longitudinal data**: Repeated observations of the same entities over time.
- **Transaction data**: A record of individual business events, where an entity may appear many times.
- **Detail data**: A table with one row per unit of observation and no summary rows.
- **Roll-up data**: A table that mixes detail records with summary rows, causing double-counting if all rows are summed.
- **Non-data rows**: Titles, source notes, blank rows, or footnotes included in a data file that are not observations.
- **Wide data**: A layout where values of one variable are spread across multiple columns.
- **Long data**: A layout where categories are in one column and measurements are in another. Usually preferred for visualization.
- **Unpivoting**: Reshaping wide data into long data.
- **Duplicate record**: Two or more rows with the same primary key, judged relative to the unit of observation.
- **Distinct count**: The number of different values in a field, used to count entities rather than rows.


## Practice Questions

1. A table's *unit of observation* is: {dv20-tablestructure-q001}
   - What a single row of the table represents
   - The number of rows in the table
   - The field used to sort the table
   - The time period the table covers

1. A table has one row for each product on each customer order. What is its unit of observation? {dv20-tablestructure-q002}
   - One product on one order
   - One customer
   - One order
   - One product

1. A key that uniquely identifies a row in its own table is a: {dv20-tablestructure-q003}
   - Primary key
   - Foreign key
   - Composite key
   - Distinct key

1. Two or more fields combined to identify a record form a: {dv20-tablestructure-q004}
   - Composite key
   - Foreign key
   - Nominal key
   - Coded key

1. A table showing each student's current GPA, one row per student, for Fall 2026 is: {dv20-tablestructure-q005}
   - Cross-sectional data
   - Longitudinal data
   - Roll-up data
   - Wide data

1. Longitudinal data means that: {dv20-tablestructure-q006}
   - The same person or item can appear in multiple rows
   - Each entity appears exactly once
   - The table contains summary rows
   - The values of one variable are spread across columns

1. A utility file has one meter reading per customer per month. How should an analyst count the number of customers? {dv20-tablestructure-q007}
   - Distinct count of customer ID
   - Count of rows
   - Sum of customer ID
   - Count of months

1. What is the main risk of roll-up data? {dv20-tablestructure-q008}
   - Summing every row double-counts the totals
   - Values are stored with the wrong storage type
   - The measurement scale is ambiguous
   - Categories are coded inconsistently

1. Which is *not* a common way to identify a summary row? {dv20-tablestructure-q009}
   - The number of decimal places in the value
   - A label such as `Total`, `Subtotal`, or `All`
   - A blank key value
   - A flag supplied by the data source

1. A file of state-level data also includes a row for "The United States." This row is best described as: {dv20-tablestructure-q010}
   - A roll-up row
   - An orphaned record
   - A duplicate record
   - An outlier

1. A downloaded file has a title and a source URL in the rows above the column headers. What should the analyst do? {dv20-tablestructure-q011}
   - Remove them so the first row holds the column names
   - Treat the title as the column header
   - Keep them as summary rows
   - Convert them to a foreign key

1. In a table with columns for Math, English, and History scores, the data is: {dv20-tablestructure-q012}
   - Wide
   - Long
   - Longitudinal
   - Cross-sectional

1. Long data is generally preferred for: {dv20-tablestructure-q013}
   - Data visualization
   - Human-readable printed reports
   - Reducing the number of rows
   - Storing primary keys

1. Reshaping a table with one column per year into `Year` and `Value` columns is called: {dv20-tablestructure-q014}
   - Unpivoting
   - Aggregating
   - Coding
   - Rolling up

1. A customer ID appearing many times in a transaction table: {dv20-tablestructure-q015}
   - Is expected, because a customer can make many purchases
   - Always indicates duplicate records
   - Means the field is a composite key
   - Means the table is cross-sectional

1. Whether a repeated row is a duplicate must be judged relative to the table's: {dv20-tablestructure-q016}
   - Unit of observation
   - Storage type
   - Measurement scale
   - Number of columns

1. Two rows share invoice number `1007`, but show different amounts. What should the analyst do? {dv20-tablestructure-q017}
   - Investigate, because it is unclear which row is correct
   - Delete either row, since they are exact duplicates
   - Sum the two amounts
   - Nothing, since repeated keys are expected
