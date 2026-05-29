from __future__ import annotations


def parse_pagination(request, default_page_size: int = 20, max_page_size: int = 100) -> tuple[int, int]:
    page_raw = request.GET.get('page', '1')
    size_raw = request.GET.get('page_size', str(default_page_size))

    try:
        page = int(page_raw)
        page_size = int(size_raw)
    except ValueError as exc:
        raise ValueError('page and page_size must be integers') from exc

    if page < 1:
        raise ValueError('page must be >= 1')
    if page_size < 1:
        raise ValueError('page_size must be >= 1')
    if page_size > max_page_size:
        raise ValueError(f'page_size must be <= {max_page_size}')

    return page, page_size


def paginate_queryset(queryset, page: int, page_size: int):
    total = queryset.count()
    start = (page - 1) * page_size
    end = start + page_size
    return queryset[start:end], total
