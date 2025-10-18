// Enhanced Automated Reporting Service for MGI Platform
// Advanced PDF generation with Puppeteer, scheduling, and email delivery

const fs = require('fs').promises;
const path = require('path');
const puppeteer = require('puppeteer');
const handlebars = require('handlebars');
const ExcelJS = require('exceljs');
const moment = require('moment');
const cron = require('node-cron');
const nodemailer = require('nodemailer');

class EnhancedReportingService {
    constructor() {
        this.reportsDir = path.join(__dirname, '../reports');
        this.templatesDir = path.join(__dirname, '../templates');
        this.templates = new Map();
        this.scheduledReports = new Map();
        this.browser = null;
        this.emailTransporter = null;
        
        this.initializeService();
    }
    
    async initializeService() {
        try {
            // Create directories
            await fs.mkdir(this.reportsDir, { recursive: true });
            await fs.mkdir(this.templatesDir, { recursive: true });
            
            // Initialize Puppeteer browser
            await this.initializeBrowser();
            
            // Load report templates
            await this.loadTemplates();
            
            // Setup email transporter
            this.setupEmailTransporter();
            
            // Register Handlebars helpers
            this.registerHandlebarsHelpers();
            
            console.log('📊 Enhanced Reporting Service initialized');
        } catch (error) {
            console.error('Failed to initialize reporting service:', error);
        }
    }
    
    async initializeBrowser() {
        this.browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu'
            ]
        });
        console.log('🌐 Puppeteer browser initialized');
    }
    
    async loadTemplates() {
        // Create default templates if they don't exist
        await this.createDefaultTemplates();
        
        // Load all template files
        const templateFiles = await fs.readdir(this.templatesDir);
        
        for (const file of templateFiles) {
            if (file.endsWith('.hbs')) {
                const templateName = path.basename(file, '.hbs');
                const templateContent = await fs.readFile(
                    path.join(this.templatesDir, file), 
                    'utf8'
                );
                this.templates.set(templateName, handlebars.compile(templateContent));
            }
        }
        
        console.log(`📄 Loaded ${this.templates.size} report templates`);
    }
    
    async createDefaultTemplates() {
        // Executive Dashboard Template
        const executiveTemplate = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{title}}</title>
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; margin: -20px -20px 30px -20px; }
        .header h1 { margin: 0; font-size: 28px; }
        .header .subtitle { opacity: 0.9; margin-top: 5px; }
        .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
        .kpi-card { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; border-left: 4px solid #667eea; }
        .kpi-value { font-size: 32px; font-weight: bold; color: #667eea; margin-bottom: 5px; }
        .kpi-label { font-size: 14px; color: #666; text-transform: uppercase; letter-spacing: 1px; }
        .section { margin-bottom: 40px; }
        .section h2 { color: #333; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
        .client-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        .client-table th, .client-table td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
        .client-table th { background: #f8f9fa; font-weight: 600; }
        .risk-high { color: #dc3545; font-weight: bold; }
        .risk-medium { color: #ffc107; font-weight: bold; }
        .risk-low { color: #28a745; font-weight: bold; }
        .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
        .chart-placeholder { background: #f8f9fa; height: 300px; display: flex; align-items: center; justify-content: center; border-radius: 8px; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{title}}</h1>
        <div class="subtitle">Generated on {{formatDate generatedAt}}</div>
    </div>
    
    <div class="kpi-grid">
        <div class="kpi-card">
            <div class="kpi-value">{{kpis.totalClients}}</div>
            <div class="kpi-label">Total Clients</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-value">{{formatCurrency kpis.monthlyRevenue}}</div>
            <div class="kpi-label">Monthly Revenue</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-value">{{kpis.profitMargin}}%</div>
            <div class="kpi-label">Profit Margin</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-value">{{kpis.atRiskClients}}</div>
            <div class="kpi-label">At Risk Clients</div>
        </div>
    </div>
    
    <div class="section">
        <h2>Client Risk Analysis</h2>
        <table class="client-table">
            <thead>
                <tr>
                    <th>Client Name</th>
                    <th>Monthly Revenue</th>
                    <th>Risk Level</th>
                    <th>Contract End</th>
                    <th>Satisfaction</th>
                </tr>
            </thead>
            <tbody>
                {{#each clients}}
                <tr>
                    <td>{{name}}</td>
                    <td>{{formatCurrency revenue}}</td>
                    <td class="risk-{{toLowerCase churnRisk}}">{{churnRisk}}</td>
                    <td>{{contractEnd}}</td>
                    <td>{{satisfaction}}/5</td>
                </tr>
                {{/each}}
            </tbody>
        </table>
    </div>
    
    <div class="section">
        <h2>Revenue Forecast</h2>
        <div class="chart-placeholder">
            Revenue Chart - {{forecast.periods}} month forecast showing {{formatCurrency forecast.projectedRevenue}} projected revenue
        </div>
    </div>
    
    <div class="footer">
        <p>This report was generated automatically by the MGI Platform on {{formatDate generatedAt}}.</p>
        <p>© 2025 TechFlow MSP Solutions - Confidential and Proprietary</p>
    </div>
</body>
</html>`;
        
        // Cost Optimization Template
        const costTemplate = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{title}}</title>
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
        .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; margin: -20px -20px 30px -20px; }
        .header h1 { margin: 0; font-size: 28px; }
        .savings-summary { background: #d4edda; padding: 20px; border-radius: 8px; margin-bottom: 30px; border-left: 4px solid #28a745; }
        .savings-amount { font-size: 36px; font-weight: bold; color: #28a745; }
        .opportunity { background: #fff; border: 1px solid #ddd; border-radius: 8px; padding: 20px; margin-bottom: 20px; }
        .opportunity h3 { color: #28a745; margin-top: 0; }
        .opportunity .savings { font-size: 24px; font-weight: bold; color: #28a745; }
        .implementation { background: #f8f9fa; padding: 15px; border-radius: 4px; margin-top: 15px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{title}}</h1>
        <div class="subtitle">Cost Optimization Analysis - {{formatDate generatedAt}}</div>
    </div>
    
    <div class="savings-summary">
        <h2>Total Potential Savings</h2>
        <div class="savings-amount">{{formatCurrency totalSavings}}</div>
        <p>Identified across {{opportunities.length}} optimization opportunities</p>
    </div>
    
    {{#each opportunities}}
    <div class="opportunity">
        <h3>{{title}}</h3>
        <div class="savings">{{formatCurrency savings}} potential savings</div>
        <p>{{description}}</p>
        <div class="implementation">
            <strong>Implementation:</strong> {{implementation}} | <strong>Effort:</strong> {{effort}}
        </div>
    </div>
    {{/each}}
</body>
</html>`;
        
        await fs.writeFile(path.join(this.templatesDir, 'executive-dashboard.hbs'), executiveTemplate);
        await fs.writeFile(path.join(this.templatesDir, 'cost-optimization.hbs'), costTemplate);
    }
    
    registerHandlebarsHelpers() {
        handlebars.registerHelper('formatCurrency', (amount) => {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
            }).format(amount);
        });
        
        handlebars.registerHelper('formatDate', (date) => {
            return moment(date).format('MMMM DD, YYYY');
        });
        
        handlebars.registerHelper('toLowerCase', (str) => {
            return str.toLowerCase();
        });
    }
    
    setupEmailTransporter() {
        if (process.env.SMTP_HOST) {
            this.emailTransporter = nodemailer.createTransporter({
                host: process.env.SMTP_HOST,
                port: process.env.SMTP_PORT || 587,
                secure: false,
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });
            console.log('📧 Email transporter configured');
        }
    }
    
    async generatePDFReport(templateName, data, options = {}) {
        const template = this.templates.get(templateName);
        if (!template) {
            throw new Error(`Template ${templateName} not found`);
        }
        
        // Prepare data with additional context
        const reportData = {
            ...data,
            generatedAt: new Date(),
            title: options.title || 'MGI Platform Report'
        };
        
        // Generate HTML from template
        const html = template(reportData);
        
        // Create PDF using Puppeteer
        const page = await this.browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        
        const pdfOptions = {
            format: 'A4',
            printBackground: true,
            margin: {
                top: '20px',
                right: '20px',
                bottom: '20px',
                left: '20px'
            },
            ...options.pdfOptions
        };
        
        const pdfBuffer = await page.pdf(pdfOptions);
        await page.close();
        
        // Save PDF file
        const timestamp = moment().format('YYYY-MM-DD_HH-mm-ss');
        const filename = `${templateName}_${timestamp}.pdf`;
        const filepath = path.join(this.reportsDir, filename);
        
        await fs.writeFile(filepath, pdfBuffer);
        
        console.log(`📄 PDF report generated: ${filename}`);
        
        return {
            filename,
            filepath,
            buffer: pdfBuffer,
            size: pdfBuffer.length
        };
    }
    
    async generateExcelReport(data, options = {}) {
        const workbook = new ExcelJS.Workbook();
        
        // Executive Summary Sheet
        const summarySheet = workbook.addWorksheet('Executive Summary');
        
        // Add headers
        summarySheet.addRow(['MGI Platform Report']);
        summarySheet.addRow(['Generated:', moment().format('YYYY-MM-DD HH:mm:ss')]);
        summarySheet.addRow([]);
        
        // KPIs section
        summarySheet.addRow(['Key Performance Indicators']);
        summarySheet.addRow(['Metric', 'Value']);
        summarySheet.addRow(['Total Clients', data.kpis?.totalClients || 0]);
        summarySheet.addRow(['Monthly Revenue', data.kpis?.monthlyRevenue || 0]);
        summarySheet.addRow(['Profit Margin', `${data.kpis?.profitMargin || 0}%`]);
        summarySheet.addRow(['At Risk Clients', data.kpis?.atRiskClients || 0]);
        
        // Client Details Sheet
        if (data.clients) {
            const clientSheet = workbook.addWorksheet('Client Analysis');
            clientSheet.addRow(['Client Name', 'Revenue', 'Risk Level', 'Contract End', 'Satisfaction']);
            
            data.clients.forEach(client => {
                clientSheet.addRow([
                    client.name,
                    client.revenue,
                    client.churnRisk,
                    client.contractEnd,
                    client.satisfaction
                ]);
            });
        }
        
        // Cost Optimization Sheet
        if (data.opportunities) {
            const costSheet = workbook.addWorksheet('Cost Optimization');
            costSheet.addRow(['Opportunity', 'Potential Savings', 'Implementation', 'Effort']);
            
            data.opportunities.forEach(opp => {
                costSheet.addRow([
                    opp.title,
                    opp.savings,
                    opp.implementation,
                    opp.effort
                ]);
            });
        }
        
        // Style the workbook
        this.styleExcelWorkbook(workbook);
        
        // Save file
        const timestamp = moment().format('YYYY-MM-DD_HH-mm-ss');
        const filename = `mgi_report_${timestamp}.xlsx`;
        const filepath = path.join(this.reportsDir, filename);
        
        await workbook.xlsx.writeFile(filepath);
        
        console.log(`📊 Excel report generated: ${filename}`);
        
        return {
            filename,
            filepath,
            workbook
        };
    }
    
    styleExcelWorkbook(workbook) {
        workbook.eachSheet(sheet => {
            // Style headers
            sheet.getRow(1).font = { bold: true, size: 16 };
            sheet.getRow(4).font = { bold: true, size: 14 };
            sheet.getRow(5).font = { bold: true };
            
            // Auto-fit columns
            sheet.columns.forEach(column => {
                let maxLength = 0;
                column.eachCell({ includeEmpty: true }, cell => {
                    const columnLength = cell.value ? cell.value.toString().length : 10;
                    if (columnLength > maxLength) {
                        maxLength = columnLength;
                    }
                });
                column.width = maxLength < 10 ? 10 : maxLength + 2;
            });
        });
    }
    
    async scheduleReport(name, templateName, dataSource, schedule, recipients = []) {
        const job = cron.schedule(schedule, async () => {
            try {
                console.log(`📅 Running scheduled report: ${name}`);
                
                // Get data from source
                const data = await this.getDataFromSource(dataSource);
                
                // Generate report
                const report = await this.generatePDFReport(templateName, data, {
                    title: name
                });
                
                // Send via email if recipients specified
                if (recipients.length > 0 && this.emailTransporter) {
                    await this.emailReport(report, recipients, name);
                }
                
                console.log(`✅ Scheduled report completed: ${name}`);
                
            } catch (error) {
                console.error(`❌ Scheduled report failed: ${name}`, error);
            }
        }, {
            scheduled: false
        });
        
        this.scheduledReports.set(name, {
            job,
            templateName,
            dataSource,
            schedule,
            recipients,
            lastRun: null
        });
        
        job.start();
        console.log(`⏰ Scheduled report: ${name} (${schedule})`);
    }
    
    async emailReport(report, recipients, subject) {
        if (!this.emailTransporter) {
            throw new Error('Email transporter not configured');
        }
        
        const mailOptions = {
            from: process.env.SMTP_FROM || 'reports@mgiplatform.com',
            to: recipients.join(', '),
            subject: `MGI Platform Report: ${subject}`,
            html: `
                <h2>MGI Platform Report</h2>
                <p>Please find the attached report generated on ${moment().format('MMMM DD, YYYY')}.</p>
                <p>This report contains confidential business intelligence data.</p>
                <br>
                <p>Best regards,<br>MGI Platform Reporting System</p>
            `,
            attachments: [{
                filename: report.filename,
                content: report.buffer
            }]
        };
        
        await this.emailTransporter.sendMail(mailOptions);
        console.log(`📧 Report emailed to ${recipients.length} recipients`);
    }
    
    async getDataFromSource(dataSource) {
        // In a real implementation, this would fetch from various data sources
        // For now, return mock data
        return {
            kpis: {
                totalClients: 47,
                monthlyRevenue: 285000,
                profitMargin: 34.2,
                atRiskClients: 3
            },
            clients: [
                {
                    name: 'ABC Manufacturing',
                    revenue: 52000,
                    churnRisk: 'High',
                    contractEnd: '2025-02-28',
                    satisfaction: 3.2
                },
                {
                    name: 'TechCorp Industries',
                    revenue: 45000,
                    churnRisk: 'Low',
                    contractEnd: '2025-12-15',
                    satisfaction: 4.8
                }
            ],
            opportunities: [
                {
                    title: 'Office 365 License Optimization',
                    savings: 4200,
                    implementation: 'Immediate',
                    effort: 'Low'
                }
            ],
            totalSavings: 10900,
            forecast: {
                periods: 6,
                projectedRevenue: 312000
            }
        };
    }
    
    getScheduledReports() {
        const reports = {};
        for (const [name, config] of this.scheduledReports) {
            reports[name] = {
                schedule: config.schedule,
                templateName: config.templateName,
                recipients: config.recipients,
                lastRun: config.lastRun
            };
        }
        return reports;
    }
    
    async cleanup() {
        if (this.browser) {
            await this.browser.close();
            console.log('🌐 Puppeteer browser closed');
        }
        
        // Stop all scheduled jobs
        for (const [name, config] of this.scheduledReports) {
            config.job.stop();
        }
        
        console.log('📊 Enhanced Reporting Service cleaned up');
    }
}

module.exports = EnhancedReportingService;
