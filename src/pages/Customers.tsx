import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Customer, PricingType } from '@/types/database';
import { Plus, Search, Edit, Trash2, Phone, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

const pricingTypes: { value: PricingType; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'dealer', label: 'Dealer' },
  { value: 'wholesale', label: 'Wholesale' },
  { value: 'retail', label: 'Retail' },
];

const defaultCustomer: Partial<Customer> = {
  customer_name: '',
  company_name: '',
  mobile: '',
  email: '',
  gst_number: '',
  address: '',
  pricing_type: 'standard',
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Partial<Customer> | null>(null);
  const [formData, setFormData] = useState<Partial<Customer>>(defaultCustomer);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const { toast } = useToast();

  useEffect(() => {
    fetchCustomers();
  }, [page, searchQuery]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('customers')
        .select('*', { count: 'exact' })
        .order('customer_name');

      if (searchQuery) {
        query = query.or(`customer_name.ilike.%${searchQuery}%,company_name.ilike.%${searchQuery}%,mobile.ilike.%${searchQuery}%`);
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, count, error } = await query;

      if (error) throw error;
      setCustomers(data || []);
      setTotal(count || 0);
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast({ title: 'Error', description: 'Failed to fetch customers', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!formData.customer_name) {
        toast({ title: 'Validation Error', description: 'Customer name is required', variant: 'destructive' });
        return;
      }

      if (editingCustomer?.id) {
        const { error } = await supabase
          .from('customers')
          .update({
            customer_name: formData.customer_name,
            company_name: formData.company_name,
            mobile: formData.mobile,
            email: formData.email,
            gst_number: formData.gst_number,
            address: formData.address,
            pricing_type: formData.pricing_type,
          })
          .eq('id', editingCustomer.id);

        if (error) throw error;
        toast({ title: 'Success', description: 'Customer updated successfully' });
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from('customers').insert({
          customer_name: formData.customer_name,
          company_name: formData.company_name,
          mobile: formData.mobile,
          email: formData.email,
          gst_number: formData.gst_number,
          address: formData.address,
          pricing_type: formData.pricing_type || 'standard',
          created_by: user?.id,
        });

        if (error) throw error;
        toast({ title: 'Success', description: 'Customer added successfully' });
      }

      setIsDialogOpen(false);
      setEditingCustomer(null);
      setFormData(defaultCustomer);
      fetchCustomers();
    } catch (error: any) {
      console.error('Error saving customer:', error);
      toast({ title: 'Error', description: error.message || 'Failed to save customer', variant: 'destructive' });
    }
  };

  const handleDelete = async (customer: Customer) => {
    if (!confirm(`Delete "${customer.customer_name}"?`)) return;

    try {
      const { error } = await supabase.from('customers').delete().eq('id', customer.id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Customer deleted successfully' });
      fetchCustomers();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to delete customer', variant: 'destructive' });
    }
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData(customer);
    setIsDialogOpen(true);
  };

  const openNewDialog = () => {
    setEditingCustomer(null);
    setFormData(defaultCustomer);
    setIsDialogOpen(true);
  };

  const columns = [
    {
      key: 'customer_name',
      header: 'Customer',
      render: (item: Customer) => (
        <div>
          <p className="font-medium">{item.customer_name}</p>
          {item.company_name && (
            <p className="text-xs text-muted-foreground">{item.company_name}</p>
          )}
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (item: Customer) => (
        <div className="space-y-1">
          {item.mobile && (
            <p className="flex items-center gap-1 text-sm">
              <Phone className="w-3 h-3" /> {item.mobile}
            </p>
          )}
          {item.email && (
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Mail className="w-3 h-3" /> {item.email}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'gst_number',
      header: 'GST Number',
      render: (item: Customer) => (
        <span className="font-mono text-sm">{item.gst_number || '-'}</span>
      ),
    },
    {
      key: 'pricing_type',
      header: 'Pricing',
      render: (item: Customer) => (
        <Badge variant="outline" className="capitalize">
          {item.pricing_type}
        </Badge>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      render: (item: Customer) => (
        <p className="text-sm text-muted-foreground max-w-xs truncate">
          {item.address || '-'}
        </p>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: Customer) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditDialog(item); }}>
            <Edit className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleDelete(item); }}>
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AppLayout>
      <PageHeader
        title="Customers"
        subtitle="Manage your customer database"
        actions={
          <Button onClick={openNewDialog}>
            <Plus className="w-4 h-4 mr-2" />
            Add Customer
          </Button>
        }
      />

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search customers..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        keyExtractor={(item) => item.id}
        loading={loading}
        emptyMessage="No customers found. Add your first customer!"
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
        }}
      />

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add Customer'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Customer Name *</Label>
              <Input
                value={formData.customer_name || ''}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                placeholder="John Doe"
              />
            </div>
            <div className="space-y-2">
              <Label>Company Name</Label>
              <Input
                value={formData.company_name || ''}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                placeholder="ABC Industries"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mobile</Label>
                <Input
                  value={formData.mobile || ''}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  placeholder="+91 9876543210"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@company.com"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>GST Number</Label>
                <Input
                  value={formData.gst_number || ''}
                  onChange={(e) => setFormData({ ...formData, gst_number: e.target.value })}
                  placeholder="22AAAAA0000A1Z5"
                />
              </div>
              <div className="space-y-2">
                <Label>Pricing Type</Label>
                <Select
                  value={formData.pricing_type || 'standard'}
                  onValueChange={(value: PricingType) => setFormData({ ...formData, pricing_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pricingTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Full address..."
                rows={3}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>
              {editingCustomer ? 'Update' : 'Add'} Customer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
