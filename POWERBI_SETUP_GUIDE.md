# 📊 Power BI Integration Guide - IntelliCore Analytics

## 🎯 **Connect Power BI to IntelliCore**

### Step 1: Start IntelliCore
```bash
cd /home/sec/mini_project/superops
./START.sh
```

### Step 2: Verify API is Running
```bash
curl http://localhost:8000/api/v1/powerbi/tech-support/overview
```

---

## 📈 **Create Tech Support Dashboard (Like Your Screenshot)**

### Method 1: Complete Dashboard (Recommended)

1. **Open Power BI Desktop**

2. **Get Data** → **Web**

3. **Enter URL**:
   ```
   http://localhost:8000/api/v1/powerbi/tech-support/complete-dashboard
   ```

4. **Click OK** → **Transform Data**

5. **Expand JSON Objects**:
   - Click on "overview" column → Expand
   - Click on "tickets_by_day_type" column → Expand
   - Click on "tickets_by_topic" column → Expand
   - etc.

6. **Create Visualizations**:

---

### Visualization 1: KPI Cards (Top Row)

**Total Tickets**:
- Visual: Card
- Field: overview.kpis.total_tickets
- Format: Number, no decimals

**First Response Rate**:
- Visual: Gauge
- Value: overview.kpis.first_response_rate
- Min: 0, Max: 100
- Target: 90

**Resolution Rate**:
- Visual: Gauge
- Value: overview.kpis.resolution_rate
- Min: 0, Max: 100
- Target: 75

**Avg Reviews**:
- Visual: Card
- Field: overview.kpis.avg_reviews
- Format: 1 decimal

**Closed Tickets**:
- Visual: Card
- Field: overview.kpis.closed_tickets

**Status Open**:
- Visual: Card
- Field: overview.kpis.status_open_count

---

### Visualization 2: Donut Chart (Weekend vs Workdays)

- **Visual**: Donut Chart
- **Legend**: tickets_by_day_type.data.day_type
- **Values**: tickets_by_day_type.data.count
- **Data Labels**: Show percentage

**Colors**:
- Weekend: Purple (#8B5CF6)
- Workdays: Purple (#A78BFA)

---

### Visualization 3: Horizontal Bar Chart (Tickets by Topic)

- **Visual**: Stacked Bar Chart (Horizontal)
- **Axis**: tickets_by_topic.data.topic
- **Legend**: "Weekend" and "Workdays"
- **Values**: 
  - tickets_by_topic.data.weekend
  - tickets_by_topic.data.workdays

**Colors**:
- Weekend: Light Purple
- Workdays: Dark Purple

**Sort**: By total (descending)

---

### Visualization 4: Bar Chart (Tickets by Product Group)

- **Visual**: Stacked Bar Chart (Horizontal)
- **Axis**: tickets_by_product_group.data.product_group
- **Legend**: "Weekend" and "Workdays"
- **Values**:
  - tickets_by_product_group.data.weekend
  - tickets_by_product_group.data.workdays

**Colors**: Same as above

---

### Visualization 5: Line Chart (Monthly Trend)

- **Visual**: Line and Stacked Column Chart
- **Axis**: tickets_by_month.data.month
- **Column Values**: 
  - tickets_by_month.data.weekend
  - tickets_by_month.data.workdays
- **Line Values**: tickets_by_month.data.total

**Colors**: Purple theme

---

### Visualization 6: Column Chart (Hourly Distribution)

- **Visual**: Clustered Column Chart
- **Axis**: tickets_by_hour.data.hour
- **Legend**: "Weekend" and "Workdays"
- **Values**:
  - tickets_by_hour.data.weekend
  - tickets_by_hour.data.workdays

---

### Visualization 7: Map (Geographic Distribution)

- **Visual**: Map
- **Location**: tickets_by_location.data.location
- **Latitude**: tickets_by_location.data.lat
- **Longitude**: tickets_by_location.data.lon
- **Size**: tickets_by_location.data.count

**Bubble Color**: Purple (#8B5CF6)

---

## 🎨 **Dashboard Styling**

### Theme Colors
```
Primary: #8B5CF6 (Purple)
Secondary: #A78BFA (Light Purple)
Background: #1E293B (Dark Blue-Gray)
Text: #F1F5F9 (Light Gray)
```

### Fonts
- **Title**: Segoe UI Bold, 24pt
- **Headers**: Segoe UI Semibold, 16pt
- **Body**: Segoe UI, 12pt

### Layout
```
┌─────────────────────────────────────────────────────┐
│  Total Tickets │ First Response │ Resolution │ etc. │
├──────────────┬──────────────────────────────────────┤
│              │                                      │
│  Donut Chart │  Horizontal Bar (Topics)            │
│              │                                      │
├──────────────┼──────────────────────────────────────┤
│              │                                      │
│  Product     │  Monthly Trend Line Chart           │
│  Bar Chart   │                                      │
│              │                                      │
├──────────────┴──────────────────────────────────────┤
│  Hourly Distribution (Column Chart)                 │
├─────────────────────────────────────────────────────┤
│  Geographic Map                                     │
└─────────────────────────────────────────────────────┘
```

---

## 🔄 **Auto-Refresh Setup**

1. **File** → **Options and Settings** → **Options**
2. **Data Load** → **Background Data**
3. Enable **Refresh every**: 5 minutes
4. Click **OK**

---

## 📊 **Method 2: Individual Endpoints**

If you want more control, connect to individual endpoints:

### Overview KPIs
```
http://localhost:8000/api/v1/powerbi/tech-support/overview
```

### Day Type Distribution
```
http://localhost:8000/api/v1/powerbi/tech-support/tickets-by-day-type
```

### Topics
```
http://localhost:8000/api/v1/powerbi/tech-support/tickets-by-topic
```

### Product Groups
```
http://localhost:8000/api/v1/powerbi/tech-support/tickets-by-product-group
```

### Monthly Trends
```
http://localhost:8000/api/v1/powerbi/tech-support/tickets-by-month
```

### Hourly Distribution
```
http://localhost:8000/api/v1/powerbi/tech-support/tickets-by-hour
```

### Geographic Data
```
http://localhost:8000/api/v1/powerbi/tech-support/tickets-by-location
```

---

## 🧪 **Test Data in Browser**

Open these URLs in your browser to see the data:

```
http://localhost:8000/api/v1/powerbi/tech-support/complete-dashboard
```

You should see JSON data like:
```json
{
  "overview": {
    "kpis": {
      "total_tickets": 2330,
      "first_response_rate": 87,
      "resolution_rate": 66,
      ...
    }
  },
  "tickets_by_day_type": {
    "data": [
      {"day_type": "Weekend", "count": 350, "percentage": 15.02},
      {"day_type": "Workdays", "count": 1980, "percentage": 84.98}
    ]
  },
  ...
}
```

---

## 📱 **Publish to Power BI Service**

1. **Sign in** to Power BI Service
2. **File** → **Publish** → **Publish to Power BI**
3. Select workspace
4. Click **Open in Power BI**

### Setup Gateway (for auto-refresh)
1. Install **Power BI Gateway** on your server
2. Configure data source: `http://localhost:8000`
3. Set refresh schedule

---

## 🎯 **Sample DAX Measures**

### Total Tickets
```dax
Total Tickets = SUM(tickets_by_day_type[count])
```

### Weekend Percentage
```dax
Weekend % = 
DIVIDE(
    SUM(tickets_by_day_type[weekend]),
    SUM(tickets_by_day_type[total])
) * 100
```

### Avg Response Time
```dax
Avg Response = AVERAGE(overview[first_response_rate])
```

---

## ✅ **Verification Checklist**

- [ ] API is running (http://localhost:8000)
- [ ] Data loads in Power BI
- [ ] All visualizations created
- [ ] Colors match theme
- [ ] Auto-refresh configured
- [ ] Dashboard published

---

## 🎉 **You're Done!**

Your Power BI dashboard is now connected to **IntelliCore Analytics Engine** and displays real-time tech support metrics!

**Dashboard Name**: Tech Support Analysis  
**Data Source**: IntelliCore Analytics Engine  
**Refresh**: Every 5 minutes  
**Status**: ✅ Live
