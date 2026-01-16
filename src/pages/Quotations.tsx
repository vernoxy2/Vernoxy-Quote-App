import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Quotation, QuotationStatus } from '@/types/database';
import { Plus, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

const statusOptions: { value: QuotationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'converted', label: 'Converted' },
];

export default function Quotations() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchQuotations();
  }, [page, searchQuery, statusFilter]);

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('quotations')
        .select(`*, customer:customers(customer_name, company_name)`, { count: 'exact' })
        .order('created_at', { ascending: false });

      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const from = (page - 1) * pageSize;
      query = query.range(from, from + pageSize - 1);

      const { data, count, error } = await query;
      if (error) throw error;
      setQuotations(data || []);
      setTotal(count || 0);
    } catch (error) {
      console.error('Error fetching quotations:', error);
      toast({ title: 'Error', description: 'Failed to fetch quotations', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (quotation: Quotation, newStatus: QuotationStatus) => {
    try {
      const { error } = await supabase
        .from('quotations')
        .update({ status: newStatus })
        .eq('id', quotation.id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Status updated' });
      fetchQuotations();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  const columns = [
    {
      key: 'quotation_number',
      header: 'Quote #',
      render: (item: Quotation) => <span className="font-medium text-primary">{item.quotation_number}</span>,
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
      render: (item: Quotation) => <span className="font-semibold">₹{Number(item.grand_total).toLocaleString()}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: Quotation) => (
        <Select value={item.status} onValueChange={(v: QuotationStatus) => handleStatusChange(item, v)}>
          <SelectTrigger className="w-32 h-8" onClick={(e) => e.stopPropagation()}>
            <StatusBadge status={item.status} />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.filter(s => s.value !== 'all').map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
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
        title="Quotations"
        subtitle="Manage and track all quotations"
        actions={
          <Button onClick={() => navigate('/quotations/new')}>
            <Plus className="w-4 h-4 mr-2" />
            New Quotation
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search quotations..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={quotations}
        keyExtractor={(item) => item.id}
        onRowClick={(item) => navigate(`/quotations/${item.id}`)}
        loading={loading}
        emptyMessage="No quotations yet. Create your first quotation!"
        pagination={{ page, pageSize, total, onPageChange: setPage }}
      />
    </AppLayout>
  );
}
