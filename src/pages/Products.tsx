import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/database';
import { Plus, Search, Edit, Trash2, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

const categories = [
  'PPR Pipes',
  'PPR Fittings',
  'Valves',
  'Pumps',
  'Motors',
  'Accessories',
];

const defaultProduct: Partial<Product> = {
  product_code: '',
  product_name: '',
  category: '',
  size_variant: '',
  brand: '',
  unit: 'pcs',
  base_price: 0,
  gst_percentage: 18,
  is_active: true,
};

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [formData, setFormData] = useState<Partial<Product>>(defaultProduct);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, [page, searchQuery, categoryFilter]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('products')
        .select('*', { count: 'exact' })
        .order('product_name');

      if (searchQuery) {
        query = query.or(`product_name.ilike.%${searchQuery}%,product_code.ilike.%${searchQuery}%`);
      }

      if (categoryFilter && categoryFilter !== 'all') {
        query = query.eq('category', categoryFilter);
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, count, error } = await query;

      if (error) throw error;
      setProducts(data || []);
      setTotal(count || 0);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({ title: 'Error', description: 'Failed to fetch products', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!formData.product_code || !formData.product_name || !formData.category) {
        toast({ title: 'Validation Error', description: 'Please fill in all required fields', variant: 'destructive' });
        return;
      }

      if (editingProduct?.id) {
        const { error } = await supabase
          .from('products')
          .update({
            product_code: formData.product_code,
            product_name: formData.product_name,
            category: formData.category,
            size_variant: formData.size_variant,
            brand: formData.brand,
            unit: formData.unit,
            base_price: formData.base_price,
            gst_percentage: formData.gst_percentage,
            is_active: formData.is_active,
          })
          .eq('id', editingProduct.id);

        if (error) throw error;
        toast({ title: 'Success', description: 'Product updated successfully' });
      } else {
        const { error } = await supabase.from('products').insert({
          product_code: formData.product_code,
          product_name: formData.product_name,
          category: formData.category,
          size_variant: formData.size_variant,
          brand: formData.brand,
          unit: formData.unit || 'pcs',
          base_price: formData.base_price || 0,
          gst_percentage: formData.gst_percentage || 18,
          is_active: formData.is_active ?? true,
        });

        if (error) throw error;
        toast({ title: 'Success', description: 'Product added successfully' });
      }

      setIsDialogOpen(false);
      setEditingProduct(null);
      setFormData(defaultProduct);
      fetchProducts();
    } catch (error: any) {
      console.error('Error saving product:', error);
      toast({ title: 'Error', description: error.message || 'Failed to save product', variant: 'destructive' });
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Delete "${product.product_name}"?`)) return;

    try {
      const { error } = await supabase.from('products').delete().eq('id', product.id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Product deleted successfully' });
      fetchProducts();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to delete product', variant: 'destructive' });
    }
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormData(product);
    setIsDialogOpen(true);
  };

  const openNewDialog = () => {
    setEditingProduct(null);
    setFormData(defaultProduct);
    setIsDialogOpen(true);
  };

  const columns = [
    {
      key: 'product_code',
      header: 'Code',
      render: (item: Product) => (
        <span className="font-mono text-sm">{item.product_code}</span>
      ),
    },
    {
      key: 'product_name',
      header: 'Product Name',
      render: (item: Product) => (
        <div>
          <p className="font-medium">{item.product_name}</p>
          {item.size_variant && (
            <p className="text-xs text-muted-foreground">{item.size_variant}</p>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (item: Product) => (
        <Badge variant="secondary">{item.category}</Badge>
      ),
    },
    {
      key: 'brand',
      header: 'Brand',
      render: (item: Product) => item.brand || '-',
    },
    {
      key: 'base_price',
      header: 'Price',
      render: (item: Product) => (
        <span className="font-medium">₹{Number(item.base_price).toLocaleString()}</span>
      ),
    },
    {
      key: 'gst_percentage',
      header: 'GST',
      render: (item: Product) => `${item.gst_percentage}%`,
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (item: Product) => (
        <Badge variant={item.is_active ? 'default' : 'secondary'}>
          {item.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: Product) => (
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
        title="Products"
        subtitle="Manage your product catalog"
        actions={
          <Button onClick={openNewDialog}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={(value) => { setCategoryFilter(value); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={products}
        keyExtractor={(item) => item.id}
        loading={loading}
        emptyMessage="No products found. Add your first product!"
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
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Product Code *</Label>
                <Input
                  value={formData.product_code || ''}
                  onChange={(e) => setFormData({ ...formData, product_code: e.target.value })}
                  placeholder="PPR-001"
                />
              </div>
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select
                  value={formData.category || ''}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Product Name *</Label>
              <Input
                value={formData.product_name || ''}
                onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                placeholder="PPR Elbow 90°"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Size/Variant</Label>
                <Input
                  value={formData.size_variant || ''}
                  onChange={(e) => setFormData({ ...formData, size_variant: e.target.value })}
                  placeholder="25mm"
                />
              </div>
              <div className="space-y-2">
                <Label>Brand</Label>
                <Input
                  value={formData.brand || ''}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="Astral"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Unit</Label>
                <Input
                  value={formData.unit || 'pcs'}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="pcs"
                />
              </div>
              <div className="space-y-2">
                <Label>Base Price (₹)</Label>
                <Input
                  type="number"
                  value={formData.base_price || ''}
                  onChange={(e) => setFormData({ ...formData, base_price: parseFloat(e.target.value) || 0 })}
                  placeholder="100"
                />
              </div>
              <div className="space-y-2">
                <Label>GST %</Label>
                <Input
                  type="number"
                  value={formData.gst_percentage || ''}
                  onChange={(e) => setFormData({ ...formData, gst_percentage: parseFloat(e.target.value) || 18 })}
                  placeholder="18"
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>
              {editingProduct ? 'Update' : 'Add'} Product
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
