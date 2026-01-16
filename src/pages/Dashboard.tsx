import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { MetricCard } from '@/components/ui/MetricCard';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { supabase } from '@/integrations/supabase/client';
import { Quotation, QuotationStatus } from '@/types/database';
import { FileText, Users, Package, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

interface DashboardMetrics {
  totalQuotations: number;
  totalCustomers: number;
  totalProducts: number;
  approvedQuotations: number;
  pendingFollowUps: number;
  conversionRate: number;
}

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalQuotations: 0,
    totalCustomers: 0,
    totalProducts: 0,
    approvedQuotations: 0,
    pendingFollowUps: 0,
    conversionRate: 0,
  });
  const [recentQuotations, setRecentQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch counts
      const [quotationsRes, customersRes, productsRes] = await Promise.all([
        supabase.from('quotations').select('id, status', { count: 'exact' }),
        supabase.from('customers').select('id', { count: 'exact' }),
        supabase.from('products').select('id', { count: 'exact' }).eq('is_active', true),
      ]);

      const quotations = quotationsRes.data || [];
      const approved = quotations.filter(q => q.status === 'approved' || q.status === 'converted').length;
      const followUps = quotations.filter(q => q.status === 'follow_up').length;
      const totalQ = quotationsRes.count || 0;

      setMetrics({
        totalQuotations: totalQ,
        totalCustomers: customersRes.count || 0,
        totalProducts: productsRes.count || 0,
        approvedQuotations: approved,
        pendingFollowUps: followUps,
        conversionRate: totalQ > 0 ? Math.round((approved / totalQ) * 100) : 0,
      });

      // Fetch recent quotations with customer data
      const { data: recentData } = await supabase
        .from('quotations')
        .select(`
          *,
          customer:customers(customer_name, company_name)
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      setRecentQuotations(recentData as Quotation[] || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const quotationColumns = [
    {
      key: 'quotation_number',
      header: 'Quote #',
      render: (item: Quotation) => (
        <span className="font-medium text-primary">{item.quotation_number}</span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (item: Quotation) => (
        <div>
          <p className="font-medium">{(item as any).customer?.customer_name || 'N/A'}</p>
          <p className="text-xs text-muted-foreground">{(item as any).customer?.company_name}</p>
        </div>
      ),
    },
    {
      key: 'grand_total',
      header: 'Amount',
      render: (item: Quotation) => (
        <span className="font-medium">₹{Number(item.grand_total).toLocaleString()}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: Quotation) => <StatusBadge status={item.status} />,
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (item: Quotation) => format(new Date(item.created_at), 'dd MMM yyyy'),
    },
  ];

  return (
    <AppLayout>
      <PageHeader 
        title="Dashboard" 
        subtitle="Overview of your quotation system"
      />

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <MetricCard
          title="Total Quotations"
          value={metrics.totalQuotations}
          icon={FileText}
          subtitle="All time"
        />
        <MetricCard
          title="Total Customers"
          value={metrics.totalCustomers}
          icon={Users}
          subtitle="Active customers"
        />
        <MetricCard
          title="Active Products"
          value={metrics.totalProducts}
          icon={Package}
          subtitle="In catalog"
        />
        <MetricCard
          title="Approved/Converted"
          value={metrics.approvedQuotations}
          icon={CheckCircle}
          subtitle="Successful quotations"
        />
        <MetricCard
          title="Pending Follow-ups"
          value={metrics.pendingFollowUps}
          icon={Clock}
          subtitle="Requires attention"
        />
        <MetricCard
          title="Conversion Rate"
          value={`${metrics.conversionRate}%`}
          icon={TrendingUp}
          subtitle="Approval ratio"
        />
      </div>

      {/* Recent Quotations */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-4">Recent Quotations</h2>
        <DataTable
          columns={quotationColumns}
          data={recentQuotations}
          keyExtractor={(item) => item.id}
          onRowClick={(item) => navigate(`/quotations/${item.id}`)}
          loading={loading}
          emptyMessage="No quotations yet. Create your first quotation!"
        />
      </div>
    </AppLayout>
  );
}
