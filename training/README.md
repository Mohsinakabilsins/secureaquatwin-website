# Training kit for the source-ranking model (ST-GNN)

The easy way: open `train_on_colab.ipynb` in Google Colab and run the cells. On your own computer:

```bash
pip install torch onnx numpy
python train.py --epochs 2 --limit 1500 --out check      # does everything run?
python train.py --epochs 60                              # train, test, export
python train.py --epochs 60 --background my_dataset.csv  # also learn the noise and gaps of your real sensors
```

`model/stgnn.onnx` goes into the digital twin under **Sensors > Load a trained model**. `model/report.csv` has the numbers for the paper.

## Files
| File | What it is |
|---|---|
| `model.py` | the ST-GNN: 1-D convolutions over the day, then graph convolutions over the pipes |
| `train.py` | training, test against the baseline, export to ONNX |
| `data/train_*.npz` | training events: tracer at the 12 sensors every 10 minutes, and the source junction |
| `data/test_same.npz`, `data/test_all.npz` | 500 test events each, never used for training. `same`: the true network equals the model. `all`: demand ±20 %, roughness ±15 %, decay 2 per day, 2 sensors off |
| `data/baseline.json` | what the baseline in the digital twin scores on the same test events |
| `data/graph.npz` | junctions, pipes, lengths, sensors |

## First run
24 epochs, seed 1, 25 minutes on a small CPU. One hour after the alarm, on the same test events as the baseline:

| Test | Model | Top 1 | Top 5 | Top 10 | Median distance of the first candidate | 90 % set holds the source |
|---|---|---|---|---|---|---|
| `same`, 431 events | ST-GNN | 7.7 % | **34.1 %** | 45.0 % | **123 m** | 92 % |
| | baseline | 8.1 % | 25.8 % | 38.1 % | 165 m | 65 % |
| `all`, 403 events | ST-GNN | 8.2 % | **29.0 %** | 39.5 % | **137 m** | 93 % |
| | baseline | 6.5 % | 21.1 % | 32.8 % | 194 m | 68 % |

This is one run with one seed, on EPANET events. Train longer and with more seeds before you put a number in the paper. Top 1 is not better than the baseline on `same`.

## Where the data comes from
Every event is one EPANET run of the E-block network with a random release: any junction, 30 to 180 minutes, 10 to 100 mg/s. Training events also carry
random errors in demand, pipe roughness and decay, so the model does not learn one perfect network by heart.

There is no labelled contamination event from the real network, so the source labels can only come from EPANET. Say this in the paper.
Real readings help in two other ways: `--background` puts real sensor noise and gaps into the training, and the digital twin compares measured pressure with EPANET.

## Rules for fair results
- Do not tune on the test events. Use the `check` value that is printed after every epoch.
- Compare on the same events and the same moment after the alarm. `report.csv` does this.
- Report the average and spread over at least three seeds.

## Use another model
Anything with these inputs and output works in the digital twin: `readings` and `mask`, float32 [1, 145, 12], and `logits`, float32 [1, 448].
