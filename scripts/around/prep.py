"""Breeding Bird Survey counts, one number per square, year and species (METHODS AR, step 1).
python3 -I scripts/around/prep.py RAW WORK    RAW holds the files of zenodo.org/records/18598453"""
import sys, polars as pl
R, W = sys.argv[1:3]
v = pl.read_csv(f'{R}/BBS_visit_dataset.csv', null_values='NA', columns=['year', 'square', 'parent_square', 'visit'])
g = pl.read_csv(f'{R}/grid_square_coordinates_lookup.csv')
# only the random sample: leave out neighbours of upland squares and the extra woodland and upland squares, which would tilt the averages
v = v.filter(pl.col('parent_square').is_null()).join(g, on='square').filter((pl.col('Scottish_woodland') == 0) & (pl.col('English_upland') == 0))
sy = v.select('square', 'year').unique()
b = pl.scan_csv(f'{R}/BBS_bird_dataset.csv', schema_overrides={'distance_band': pl.Utf8}, null_values='NA')
b = b.with_columns(n=pl.sum_horizontal(pl.col('^section_.*$'))).group_by('year', 'square', 'species_code', 'visit').agg(pl.col('n').sum())      # all distances and sections of a visit
b = b.group_by('year', 'square', 'species_code').agg(pl.col('n').max()).collect(engine='streaming').join(sy, on=['square', 'year'])              # the better of the two visits, as the BTO does
b.write_parquet(f'{W}/counts.parquet'); sy.join(g, on='square').write_parquet(f'{W}/walks.parquet'); print(sy.shape, b.shape)
