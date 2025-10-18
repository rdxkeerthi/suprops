// Shared Data Service for MGI Platform
// Ensures consistent data across all dashboard views

class MGIDataService {
    constructor() {
        this.data = {
            // Company Overview
            company: {
                name: "TechFlow MSP Solutions",
                clients: 47,
                monthlyRevenue: 285000,
                profitMargin: 34.2,
                atRiskClients: 3,
                lastUpdated: new Date()
            },
            
            // Client Data with detailed profiles
            clients: [
                {
                    id: 1,
                    name: "TechCorp Industries",
                    revenue: 45000,
                    margin: 38.5,
                    churnRisk: "Low",
                    riskScore: 15,
                    contractEnd: "2025-12-15",
                    services: ["Cloud Infrastructure", "Security", "Backup"],
                    lastTicket: "2025-01-10",
                    satisfaction: 4.8,
                    employees: 150
                },
                {
                    id: 2,
                    name: "Digital Solutions LLC",
                    revenue: 32000,
                    margin: 35.2,
                    churnRisk: "Low",
                    riskScore: 22,
                    contractEnd: "2025-08-30",
                    services: ["Managed IT", "Cloud Storage", "Help Desk"],
                    lastTicket: "2025-01-08",
                    satisfaction: 4.6,
                    employees: 85
                },
                {
                    id: 3,
                    name: "CloudFirst Technologies",
                    revenue: 28000,
                    margin: 31.8,
                    churnRisk: "Medium",
                    riskScore: 65,
                    contractEnd: "2025-03-20",
                    services: ["Cloud Migration", "Security", "Monitoring"],
                    lastTicket: "2024-12-28",
                    satisfaction: 3.9,
                    employees: 120
                },
                {
                    id: 4,
                    name: "ABC Manufacturing Corp",
                    revenue: 52000,
                    margin: 29.4,
                    churnRisk: "High",
                    riskScore: 85,
                    contractEnd: "2025-02-28",
                    services: ["ERP Support", "Network Management", "Backup"],
                    lastTicket: "2024-12-15",
                    satisfaction: 3.2,
                    employees: 200
                },
                {
                    id: 5,
                    name: "Retail Plus Group",
                    revenue: 38000,
                    margin: 27.1,
                    churnRisk: "High",
                    riskScore: 78,
                    contractEnd: "2025-04-15",
                    services: ["POS Support", "Network Security", "Cloud Storage"],
                    lastTicket: "2024-12-20",
                    satisfaction: 3.4,
                    employees: 95
                }
            ],
            
            // Sales Pipeline Data
            salesPipeline: [
                {
                    id: 1,
                    prospect: "InnovateNow Startup",
                    value: 25000,
                    stage: "Proposal Sent",
                    probability: 75,
                    closeDate: "2025-02-15",
                    services: ["Cloud Setup", "Security Implementation"],
                    contact: "Sarah Johnson",
                    employees: 45
                },
                {
                    id: 2,
                    prospect: "GreenTech Solutions",
                    value: 42000,
                    stage: "Negotiation",
                    probability: 60,
                    closeDate: "2025-03-01",
                    services: ["Full IT Outsourcing", "Compliance Management"],
                    contact: "Mike Chen",
                    employees: 180
                },
                {
                    id: 3,
                    prospect: "HealthCare Partners",
                    value: 65000,
                    stage: "Discovery",
                    probability: 40,
                    closeDate: "2025-04-30",
                    services: ["HIPAA Compliance", "Cloud Migration", "24/7 Support"],
                    contact: "Dr. Lisa Rodriguez",
                    employees: 250
                },
                {
                    id: 4,
                    prospect: "Legal Eagles LLP",
                    value: 18000,
                    stage: "Qualified Lead",
                    probability: 30,
                    closeDate: "2025-03-15",
                    services: ["Document Management", "Security", "Backup"],
                    contact: "James Wilson",
                    employees: 25
                }
            ],
            
            // Cost Optimization Opportunities
            costOptimization: [
                {
                    id: 1,
                    title: "Office 365 License Optimization",
                    description: "28% of licenses unused across 5 clients",
                    savings: 4200,
                    clients: ["TechCorp Industries", "Digital Solutions LLC", "CloudFirst Technologies"],
                    implementation: "Immediate",
                    effort: "Low"
                },
                {
                    id: 2,
                    title: "Security Tool Consolidation",
                    description: "Multiple overlapping security solutions",
                    savings: 3800,
                    clients: ["ABC Manufacturing Corp", "Retail Plus Group"],
                    implementation: "30 days",
                    effort: "Medium"
                },
                {
                    id: 3,
                    title: "Cloud Storage Tier Optimization",
                    description: "Right-size storage allocations and access tiers",
                    savings: 2900,
                    clients: ["TechCorp Industries", "CloudFirst Technologies"],
                    implementation: "14 days",
                    effort: "Low"
                }
            ],
            
            // Revenue Forecast Data (2025)
            revenueData: {
                historical: [
                    { month: "Jan 2025", actual: 275000, forecast: null },
                    { month: "Feb 2025", actual: 282000, forecast: null },
                    { month: "Mar 2025", actual: 285000, forecast: null }
                ],
                forecast: [
                    { month: "Apr 2025", actual: null, forecast: 292000 },
                    { month: "May 2025", actual: null, forecast: 298000 },
                    { month: "Jun 2025", actual: null, forecast: 305000 },
                    { month: "Jul 2025", actual: null, forecast: 312000 }
                ]
            },
            
            // System Health
            systemHealth: {
                serverStatus: "Online",
                agentsActive: 6,
                agentsTotal: 6,
                integrations: 4,
                uptime: "99.8%",
                lastUpdate: new Date()
            }
        };
        
        // Auto-update data every 30 seconds
        setInterval(() => this.simulateRealTimeUpdates(), 30000);
    }
    
    // Get all data
    getAllData() {
        return this.data;
    }
    
    // Get specific data sections
    getClients() {
        return this.data.clients;
    }
    
    getHighRiskClients() {
        return this.data.clients.filter(client => client.churnRisk === "High");
    }
    
    getMediumRiskClients() {
        return this.data.clients.filter(client => client.churnRisk === "Medium");
    }
    
    getSalesPipeline() {
        return this.data.salesPipeline;
    }
    
    getCostOptimization() {
        return this.data.costOptimization;
    }
    
    getRevenueData() {
        return this.data.revenueData;
    }
    
    getKPIs() {
        const clients = this.data.clients;
        const highRisk = clients.filter(c => c.churnRisk === "High").length;
        const totalRevenue = clients.reduce((sum, c) => sum + c.revenue, 0);
        const avgMargin = clients.reduce((sum, c) => sum + c.margin, 0) / clients.length;
        const totalSavings = this.data.costOptimization.reduce((sum, o) => sum + o.savings, 0);
        const weightedRisk = clients.reduce((sum, client) => {
            return sum + (client.riskScore || 0);
        }, 0);
        const churnRiskPercent = clients.length ? Math.round((weightedRisk / (clients.length * 100)) * 1000) / 10 : 0;
        
        return {
            totalClients: clients.length,
            monthlyRevenue: totalRevenue,
            profitMargin: Math.round(avgMargin * 10) / 10,
            atRiskClients: highRisk,
            churnRisk: churnRiskPercent,
            costSavings: totalSavings,
            pipelineValue: this.data.salesPipeline.reduce((sum, p) => sum + p.value, 0)
        };
    }
    
    // Simulate real-time updates
    simulateRealTimeUpdates() {
        const variation = () => (Math.random() - 0.5) * 0.05; // ±2.5% variation
        
        // Update client revenues slightly
        this.data.clients.forEach(client => {
            client.revenue = Math.round(client.revenue * (1 + variation()));
            client.margin = Math.round((client.margin * (1 + variation())) * 10) / 10;
        });
        
        // Update pipeline probabilities
        this.data.salesPipeline.forEach(deal => {
            deal.probability = Math.max(10, Math.min(90, deal.probability + (Math.random() - 0.5) * 10));
        });
        
        this.data.company.lastUpdated = new Date();
        this.data.systemHealth.lastUpdate = new Date();
        
        // Trigger update event
        window.dispatchEvent(new CustomEvent('mgiDataUpdated', { detail: this.data }));
    }
    
    // Generate reports
    generateReport(type, clientId = null) {
        const timestamp = new Date().toISOString().split('T')[0];
        
        switch(type) {
            case 'profitability':
                return {
                    title: `Profitability Analysis Report - ${timestamp}`,
                    data: this.getKPIs(),
                    clients: this.getClients(),
                    generated: new Date()
                };
            case 'churn':
                return {
                    title: `Churn Risk Assessment - ${timestamp}`,
                    highRisk: this.getHighRiskClients(),
                    mediumRisk: this.getMediumRiskClients(),
                    generated: new Date()
                };
            case 'cost':
                return {
                    title: `Cost Optimization Report - ${timestamp}`,
                    opportunities: this.getCostOptimization(),
                    totalSavings: this.getCostOptimization().reduce((sum, o) => sum + o.savings, 0),
                    generated: new Date()
                };
            default:
                return null;
        }
    }
}

// Create global instance
window.mgiData = new MGIDataService();

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MGIDataService;
}
