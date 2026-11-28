import { useQuery } from '@tanstack/react-query'
import { DEFAULT_SORT } from '@/constants'
import { queryKeys } from '@/queryKeys'
import { productService } from '@/services/product.service'

export const useNewArrivals = () =>
  useQuery({
    queryKey: queryKeys.newArrivals,
    queryFn: () =>
      productService.getProducts({
        page: 0,
        size: 8,
        sortBy: DEFAULT_SORT
      }),
    select: (page) => page.content
  })
